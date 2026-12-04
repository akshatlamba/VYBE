import { NextRequest, NextResponse } from "next/server";
import { APPLICATIONS_STORE } from "@/lib/data/mock-db";
import { TaskCreateSchema } from "@/lib/validations/api-schemas";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = TaskCreateSchema.parse({
      ...body,
      application_id: params.id,
    });

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const res = await fetch(
          `${backendUrl}/applications/${encodeURIComponent(params.id)}/tasks`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              title: validated.title,
              due_date: validated.due_date,
              priority: validated.priority,
            }),
          }
        );
        if (res.ok) {
          return NextResponse.json(await res.json());
        }
        if (isBackendAuthOrClientError(res.status)) {
          return propagateBackendError(res);
        }
      } catch {
        // Offline fallback
      }
    }

    const app = APPLICATIONS_STORE.find((a) => a.id === params.id);
    if (!app) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Application not found" } },
        { status: 404 }
      );
    }

    const newTask = {
      id: `task-${Date.now()}`,
      application_id: params.id,
      title: validated.title,
      due_date: validated.due_date || new Date().toISOString().split("T")[0],
      priority: validated.priority,
      completed: false,
    };

    app.tasks.push(newTask);

    return NextResponse.json({
      success: true,
      data: newTask,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: err.message, details: err.errors },
      },
      { status: 400 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const { task_id, completed } = body;

    if (!task_id) {
      return NextResponse.json(
        { success: false, error: { code: "MISSING_TASK_ID", message: "task_id is required" } },
        { status: 400 }
      );
    }

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const res = await fetch(
          `${backendUrl}/applications/${encodeURIComponent(params.id)}/tasks/${encodeURIComponent(task_id)}`,
          {
            method: "PATCH",
            headers,
            body: JSON.stringify({ completed }),
          }
        );
        if (res.ok) {
          return NextResponse.json(await res.json());
        }
        if (isBackendAuthOrClientError(res.status)) {
          return propagateBackendError(res);
        }
      } catch {
        // Offline fallback
      }
    }

    const app = APPLICATIONS_STORE.find((a) => a.id === params.id);
    if (!app) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Application not found" } },
        { status: 404 }
      );
    }

    const task = app.tasks.find((t) => t.id === task_id);
    if (!task) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Task not found" } },
        { status: 404 }
      );
    }

    task.completed = typeof completed === "boolean" ? completed : !task.completed;

    return NextResponse.json({
      success: true,
      data: task,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_ERROR", message: err.message },
      },
      { status: 500 }
    );
  }
}
