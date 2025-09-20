import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sanitizeFileName(fileName: string, maxLength: number = 255): string {
  // Remove or replace invalid characters
  let sanitized = fileName.replace(/[<>:"/\\|?*]/g, '_')
  
  // Remove leading/trailing dots and spaces
  sanitized = sanitized.replace(/^[.\s]+|[.\s]+$/g, '')
  
  // Truncate if too long
  if (sanitized.length > maxLength) {
    const ext = sanitized.lastIndexOf('.')
    if (ext > 0 && ext > maxLength - 10) {
      const name = sanitized.substring(0, ext)
      const extension = sanitized.substring(ext)
      sanitized = name.substring(0, maxLength - extension.length) + extension
    } else {
      sanitized = sanitized.substring(0, maxLength)
    }
  }
  
  // Fallback if empty
  if (!sanitized) {
    sanitized = 'sanitized_file.txt'
  }
  
  return sanitized
}

export function formatFileProcessingError(error: unknown): string {
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  return 'An unknown error occurred'
}
