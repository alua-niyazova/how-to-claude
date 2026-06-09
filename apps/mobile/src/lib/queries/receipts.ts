import { useMutation } from '@tanstack/react-query'
import { uploadReceipt, type UploadResult } from '@/lib/api/upload'

type UploadInput = { uri: string; width: number; height: number }

export function useUploadReceipt() {
  return useMutation<UploadResult, Error, UploadInput>({
    mutationFn: ({ uri, width, height }) => uploadReceipt(uri, width, height),
  })
}
