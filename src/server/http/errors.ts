import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    code: string,
    status: number,
    message: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function jsonOk<T>(data: T, status = 200, message?: string) {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(message ? { message } : {}),
    },
    { status }
  );
}

export function mapRpcError(err: { message?: string; code?: string } | null): AppError {
  const msg = err?.message ?? 'Terjadi kesalahan pada server.';

  if (msg.startsWith('NOT_FOUND:')) {
    return new AppError('NOT_FOUND', 404, msg.replace(/^NOT_FOUND:\s*/, ''));
  }
  if (msg.startsWith('VERSION_CONFLICT:')) {
    return new AppError('VERSION_CONFLICT', 409, msg.replace(/^VERSION_CONFLICT:\s*/, ''));
  }
  if (msg.startsWith('SLOT_CONFLICT:') || err?.code === '23505') {
    return new AppError(
      'SLOT_CONFLICT',
      409,
      'Slot sudah terisi oleh order broadcast lain. Silakan pilih tanggal atau jam lain.'
    );
  }
  if (
    msg.startsWith('PAST_SLOT:') ||
    msg.startsWith('INVALID_TRANSITION:') ||
    msg.startsWith('INVALID_STATUS:') ||
    msg.startsWith('INVALID_ACTION:') ||
    msg.startsWith('VALIDATION_ERROR:')
  ) {
    return new AppError('VALIDATION_ERROR', 400, msg.replace(/^[A-Z_]+:\s*/, ''));
  }
  if (msg.startsWith('SELF_LOCKOUT:') || msg.startsWith('LAST_SUPER_ADMIN:')) {
    return new AppError('FORBIDDEN_OPERATION', 400, msg.replace(/^[A-Z_]+:\s*/, ''));
  }

  return new AppError('INTERNAL_ERROR', 500, 'Terjadi kesalahan pada server. Silakan coba lagi.');
}

export function jsonError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        code: error.code,
        message: error.message,
        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
      },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      {
        success: false,
        code: 'VALIDATION_ERROR',
        message: Object.values(fieldErrors)[0] ?? 'Input tidak valid.',
        fieldErrors,
      },
      { status: 400 }
    );
  }

  console.error('Unhandled API error:', error);
  return NextResponse.json(
    {
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'Terjadi kesalahan pada server. Silakan coba lagi.',
    },
    { status: 500 }
  );
}
