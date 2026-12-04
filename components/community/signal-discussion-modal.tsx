"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  MessageSquare,
  ThumbsUp,
  Flag,
  Send,
  X,
  AlertCircle,
  CheckCircle,
  CornerDownRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { api } from "@/lib/api/client";

interface DiscussionModalProps {
  signalId: string;
  signalTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

interface Post {
  id: number;
  student_id: number;
  author_name: string;
  content: string;
  helpful_count: number;
  comment_count: number;
  created_at: string;
}

interface CommentNode {
  id: number;
  post_id: number;
  student_id: number;
  author_name: string;
  parent_comment_id: number | null;
  content: string;
  created_at: string;
  replies?: CommentNode[];
}

function buildCommentTree(flat: CommentNode[]): CommentNode[] {
  const byId = new Map<number, CommentNode>();
  flat.forEach((c) => {
    byId.set(c.id, { ...c, replies: [] });
  });
  const roots: CommentNode[] = [];
  byId.forEach((node) => {
    if (node.parent_comment_id && byId.has(node.parent_comment_id)) {
      byId.get(node.parent_comment_id)!.replies!.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export function SignalDiscussionModal({
  signalId,
  signalTitle,
  isOpen,
  onClose,
}: DiscussionModalProps) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<number, CommentNode[]>>({});
  const [expandedThreads, setExpandedThreads] = useState<Record<number, boolean>>({});
  const [loadingThreadId, setLoadingThreadId] = useState<number | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyTarget, setReplyTarget] = useState<{
    postId: number;
    parentCommentId: number | null;
    replyingToAuthor: string;
  } | null>(null);
  const [submittingCommentFor, setSubmittingCommentFor] = useState<number | null>(null);
  const [feedbackError, setFeedbackError] = useState<string>("");

  const [newContent, setNewContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: "post" | "comment";
    id: number;
  } | null>(null);
  const [reportReason, setReportReason] = useState("spam");
  const [reportSuccess, setReportSuccess] = useState(false);

  const loadCommentsForPost = useCallback(async (postId: number) => {
    setLoadingThreadId(postId);
    try {
      const res = await api.community.getComments(postId);
      if (res.is_live && res.success) {
        setCommentsByPost((prev) => ({ ...prev, [postId]: res.data }));
      } else {
        setCommentsByPost((prev) => {
          if (prev[postId]) return prev;
          const now = Date.now();
          const mockComments: CommentNode[] =
            postId === 1
              ? [
                  {
                    id: 101,
                    post_id: 1,
                    student_id: 2,
                    author_name: "Riya Sen",
                    parent_comment_id: null,
                    content: "Yes — we benchmarked 4-bit Q4_K_M on a Ryzen laptop and got 32 tokens/sec.",
                    created_at: new Date(now - 3600000 * 2).toISOString(),
                  },
                  {
                    id: 102,
                    post_id: 1,
                    student_id: 3,
                    author_name: "Kabir Sharma",
                    parent_comment_id: 101,
                    content: "Did you use llama.cpp or PyTorch executorch for the benchmarks?",
                    created_at: new Date(now - 3600000).toISOString(),
                  },
                ]
              : postId === 2
              ? [
                  {
                    id: 201,
                    post_id: 2,
                    student_id: 1,
                    author_name: "Aarav Patel",
                    parent_comment_id: null,
                    content: "Zero-cloud latency is huge for campus pitch demos where Wi-Fi drops.",
                    created_at: new Date(now - 3600000 * 5).toISOString(),
                  },
                ]
              : [];
          return { ...prev, [postId]: mockComments };
        });
      }
    } finally {
      setLoadingThreadId(null);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setFeedbackError("");
    async function loadDiscussions() {
      setLoading(true);
      try {
        const res = await api.community.getPosts(signalId);
        if (res.is_live && res.success && Array.isArray(res.data)) {
          setPosts(res.data);
          if (res.data.length > 0) {
            const firstId = res.data[0].id;
            setExpandedThreads({ [firstId]: true });
            loadCommentsForPost(firstId);
          }
        } else {
          const mockPosts: Post[] = [
            {
              id: 1,
              student_id: 1,
              author_name: "Aarav Patel",
              content: "This breakthrough directly impacts how we build agent workflows. Anyone trying out local SLM quantization with PyTorch?",
              helpful_count: 4,
              comment_count: 2,
              created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
            },
            {
              id: 2,
              student_id: 2,
              author_name: "Riya Sen",
              content: "From a startup angle, edge latency reduction means we can offer zero-data-leakage enterprise demos without running massive cloud GPU clusters.",
              helpful_count: 6,
              comment_count: 1,
              created_at: new Date(Date.now() - 3600000 * 8).toISOString(),
            },
          ];
          setPosts(mockPosts);
          setExpandedThreads({ 1: true });
          loadCommentsForPost(1);
        }
      } finally {
        setLoading(false);
      }
    }
    loadDiscussions();
  }, [isOpen, signalId, loadCommentsForPost]);

  const toggleThread = (postId: number) => {
    const nextOpen = !expandedThreads[postId];
    setExpandedThreads((prev) => ({ ...prev, [postId]: nextOpen }));
    if (nextOpen && !commentsByPost[postId]) {
      loadCommentsForPost(postId);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim() || submitting) return;
    setFeedbackError("");

    const trimmed = newContent.trim();
    const recentDup = posts.find(
      (p) =>
        p.student_id === (user.id || 1) &&
        p.content === trimmed &&
        Date.now() - new Date(p.created_at).getTime() < 24 * 3600 * 1000
    );
    if (recentDup) {
      setFeedbackError("You have already posted this content recently (24h duplicate guard).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.community.createPost({
        student_id: user.id || 1,
        signal_id: signalId,
        content: trimmed,
        post_type: "discussion",
      });
      if (res.success && res.data) {
        setPosts((prev) => [res.data, ...prev]);
        setExpandedThreads((prev) => ({ ...prev, [res.data.id]: true }));
        setNewContent("");
      } else if (res.is_live && res.error) {
        setFeedbackError(res.error);
      } else {
        const newPost: Post = {
          id: Date.now(),
          student_id: user.id || 1,
          author_name: user.name || "Student",
          content: trimmed,
          helpful_count: 0,
          comment_count: 0,
          created_at: new Date().toISOString(),
        };
        setPosts((prev) => [newPost, ...prev]);
        setExpandedThreads((prev) => ({ ...prev, [newPost.id]: true }));
        setNewContent("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    const draft = (replyDrafts[postId] || "").trim();
    if (draft.length < 2 || submittingCommentFor === postId) return;
    setFeedbackError("");

    const existingList = commentsByPost[postId] || [];
    const recentDup = existingList.find(
      (c) =>
        c.student_id === (user.id || 1) &&
        c.content === draft &&
        Date.now() - new Date(c.created_at).getTime() < 24 * 3600 * 1000
    );
    if (recentDup) {
      setFeedbackError("You have already sent this comment recently (24h duplicate guard).");
      return;
    }

    const activeParentId =
      replyTarget?.postId === postId ? replyTarget.parentCommentId : null;

    setSubmittingCommentFor(postId);
    try {
      const res = await api.community.createComment(postId, {
        student_id: user.id || 1,
        content: draft,
        parent_comment_id: activeParentId,
      });

      if (res.success && res.data) {
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), res.data],
        }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p
          )
        );
        setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
        if (replyTarget?.postId === postId) setReplyTarget(null);
      } else if (res.is_live && res.error) {
        setFeedbackError(res.error);
      } else {
        const created: CommentNode = {
          id: Date.now(),
          post_id: postId,
          student_id: user.id || 1,
          author_name: user.name || "Student",
          parent_comment_id: activeParentId,
          content: draft,
          created_at: new Date().toISOString(),
        };
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), created],
        }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p
          )
        );
        setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
        if (replyTarget?.postId === postId) setReplyTarget(null);
      }
    } finally {
      setSubmittingCommentFor(null);
    }
  };

  const handleVote = async (postId: number) => {
    const res = await api.community.toggleVote(postId, user.id || 1);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              helpful_count:
                res.success && typeof res.helpful_count === "number"
                  ? res.helpful_count
                  : p.helpful_count + 1,
            }
          : p
      )
    );
  };

  const handleReport = async () => {
    if (!reportTarget) return;
    setFeedbackError("");
    const res = await api.community.reportTarget({
      reporter_student_id: user.id || 1,
      target_type: reportTarget.type,
      target_id: reportTarget.id,
      reason: reportReason,
    });
    if (!res.success && res.error) {
      setFeedbackError(res.error);
      setReportTarget(null);
      return;
    }
    setReportSuccess(true);
    setTimeout(() => {
      setReportTarget(null);
      setReportSuccess(false);
    }, 1500);
  };

  const renderCommentBranch = (node: CommentNode, postId: number, depth: number = 0) => {
    const cappedDepth = Math.min(depth, 3);
    return (
      <div
        key={node.id}
        className={
          cappedDepth > 0
            ? "ml-4 pl-3 border-l-2 border-black/10 dark:border-white/15 mt-2"
            : "mt-2"
        }
      >
        <div className="p-2.5 rounded-xl bg-white/65 dark:bg-white/[0.03] border border-black/5 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-5 h-5 rounded-full bg-[#D9C9F5] text-[#1E1E22] flex items-center justify-center font-bold text-[9px] shrink-0">
                {node.author_name[0]}
              </div>
              <span className="text-[11px] font-semibold text-[#121218] dark:text-white truncate">
                {node.author_name}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {new Date(node.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setExpandedThreads((prev) => ({ ...prev, [postId]: true }));
                  setReplyTarget({
                    postId,
                    parentCommentId: node.id,
                    replyingToAuthor: node.author_name,
                  });
                }}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2F6BFF] dark:text-[#D3E57A] hover:underline"
              >
                <CornerDownRight className="w-2.5 h-2.5" />
                Reply
              </button>
              <button
                type="button"
                onClick={() => setReportTarget({ type: "comment", id: node.id })}
                className="text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 text-[10px]"
                title="Report comment"
              >
                <Flag className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
            {node.content}
          </p>
        </div>

        {node.replies &&
          node.replies.length > 0 &&
          node.replies.map((child) => renderCommentBranch(child, postId, depth + 1))}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl max-h-[85vh] bg-white/[0.84] dark:bg-[#14141C]/[0.82] backdrop-blur-2xl backdrop-saturate-[170%] rounded-[28px] border border-white/60 dark:border-white/[0.14] shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 border-b border-black/5 dark:border-white/10 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D3E57A]/25 text-[#425008] dark:text-[#D3E57A] text-[11px] font-bold mb-1">
              <MessageSquare className="w-3 h-3" />
              Community Discussion · Threaded Replies
            </div>
            <h3 className="font-bold text-base text-[#1E1E22] dark:text-white line-clamp-1">
              {signalTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedbackError && (
          <div className="mx-5 mt-3 px-3.5 py-2.5 rounded-xl bg-rose-500/[0.12] border border-rose-500/25 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {feedbackError}
            </span>
            <button
              type="button"
              onClick={() => setFeedbackError("")}
              className="text-rose-500 hover:text-rose-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Discussions Feed */}
        <div className="flex-1 p-5 overflow-y-auto flex flex-col gap-3">
          {loading ? (
            <p className="text-xs text-slate-600 dark:text-slate-300 text-center py-8">Loading discussions...</p>
          ) : posts.length === 0 ? (
            <div className="text-center py-10">
              <MessageSquare className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">No discussions yet</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">Be the first to share your take on this signal.</p>
            </div>
          ) : (
            posts.map((post) => {
              const isExpanded = Boolean(expandedThreads[post.id]);
              const flatComments = commentsByPost[post.id] || [];
              const commentTree = buildCommentTree(flatComments);
              const displayedCount = Math.max(post.comment_count || 0, flatComments.length);

              return (
                <div
                  key={post.id}
                  className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/10 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#D3E57A] text-[#1E1E22] flex items-center justify-center font-bold text-[10px]">
                        {post.author_name[0]}
                      </div>
                      <span className="text-xs font-semibold text-[#121218] dark:text-white">
                        {post.author_name}
                      </span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">
                        {new Date(post.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <button
                      onClick={() => setReportTarget({ type: "post", id: post.id })}
                      className="text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 text-[11px] flex items-center gap-1 transition-colors"
                      title="Report post"
                    >
                      <Flag className="w-3 h-3" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
                    {post.content}
                  </p>

                  <div className="flex items-center justify-between gap-3 pt-2 mt-1 border-t border-black/5 dark:border-white/10">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleVote(post.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-[#121218] dark:hover:text-[#D3E57A] transition-colors"
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span>Helpful ({post.helpful_count})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleThread(post.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F6BFF] dark:text-[#D3E57A] hover:underline"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Replies ({displayedCount})</span>
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setExpandedThreads((prev) => ({ ...prev, [post.id]: true }));
                        if (!commentsByPost[post.id]) loadCommentsForPost(post.id);
                        setReplyTarget({
                          postId: post.id,
                          parentCommentId: null,
                          replyingToAuthor: post.author_name,
                        });
                      }}
                      className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white"
                    >
                      + Reply
                    </button>
                  </div>

                  {/* Nested Replies Thread */}
                  {isExpanded && (
                    <div className="mt-2 pt-2 border-t border-black/5 dark:border-white/10">
                      {loadingThreadId === post.id ? (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 py-1">Loading thread...</p>
                      ) : commentTree.length === 0 ? (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 py-1">No replies yet. Start the thread below.</p>
                      ) : (
                        <div className="flex flex-col">
                          {commentTree.map((node) => renderCommentBranch(node, post.id, 0))}
                        </div>
                      )}

                      {replyTarget?.postId === post.id && (
                        <div className="mt-2 flex items-center justify-between text-[10px] px-2.5 py-1 rounded-lg bg-[#D3E57A]/15 text-[#425008] dark:text-[#D3E57A]">
                          <span>
                            Replying to <strong>@{replyTarget.replyingToAuthor}</strong>
                            {replyTarget.parentCommentId ? " (nested reply)" : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => setReplyTarget(null)}
                            className="hover:underline font-semibold"
                          >
                            Reset
                          </button>
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="mt-2.5 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          placeholder={
                            replyTarget?.postId === post.id && replyTarget.parentCommentId
                              ? `Reply to ${replyTarget.replyingToAuthor}...`
                              : "Write a reply to this thread..."
                          }
                          value={replyDrafts[post.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          minLength={2}
                          maxLength={1500}
                          className="flex-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#1E1E24] border border-black/10 dark:border-white/15 text-[11px] text-[#121218] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none focus:border-[#D3E57A]"
                        />
                        <button
                          type="submit"
                          disabled={
                            (replyDrafts[post.id] || "").trim().length < 2 ||
                            submittingCommentFor === post.id
                          }
                          className="px-3 py-1.5 rounded-full bg-[#1E1E22] text-white dark:bg-[#D3E57A] dark:text-[#1E1E22] text-[11px] font-semibold disabled:opacity-40"
                        >
                          {submittingCommentFor === post.id ? "..." : "Reply"}
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Inline Report Dialog */}
                  {reportTarget &&
                    ((reportTarget.type === "post" && reportTarget.id === post.id) ||
                      (reportTarget.type === "comment" &&
                        flatComments.some((c) => c.id === reportTarget.id))) && (
                      <div className="mt-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs">
                        {reportSuccess ? (
                          <p className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" /> Report submitted for moderation review.
                          </p>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <p className="font-semibold text-rose-700 dark:text-rose-300">
                              Report this {reportTarget.type}:
                            </p>
                            <select
                              value={reportReason}
                              onChange={(e) => setReportReason(e.target.value)}
                              className="px-2 py-1 rounded-lg bg-white dark:bg-[#1E1E24] text-[#1E1E22] dark:text-white text-xs border border-black/10 dark:border-white/10"
                            >
                              <option value="spam" className="bg-white dark:bg-[#1E1E24]">Spam / Advertising</option>
                              <option value="misinformation" className="bg-white dark:bg-[#1E1E24]">Misinformation</option>
                              <option value="harassment" className="bg-white dark:bg-[#1E1E24]">Harassment or Abuse</option>
                              <option value="inappropriate" className="bg-white dark:bg-[#1E1E24]">Inappropriate content</option>
                            </select>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={handleReport}
                                className="px-3 py-1 rounded-full bg-rose-600 text-white font-semibold text-[11px]"
                              >
                                Submit Report
                              </button>
                              <button
                                type="button"
                                onClick={() => setReportTarget(null)}
                                className="px-3 py-1 rounded-full text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                </div>
              );
            })
          )}
        </div>

        {/* Post Form */}
        <form onSubmit={handlePost} className="p-4 border-t border-black/5 dark:border-white/10 flex gap-2">
          <input
            type="text"
            placeholder="Share your perspective or ask the student community..."
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            minLength={5}
            maxLength={1000}
            required
            className="flex-1 px-4 py-2.5 rounded-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/15 text-xs text-[#121218] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none focus:border-[#D3E57A]"
          />
          <button
            type="submit"
            disabled={newContent.trim().length < 5 || submitting}
            className="px-5 py-2.5 rounded-full bg-[#1E1E22] text-white dark:bg-white dark:text-[#1E1E22] text-xs font-semibold disabled:opacity-40 flex items-center gap-1.5 transition-opacity"
          >
            <Send className="w-3.5 h-3.5" />
            Post
          </button>
        </form>
      </div>
    </div>
  );
}
