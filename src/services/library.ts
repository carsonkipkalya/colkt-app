import { invokeCommand } from './ipc'
import type {
  CreateMediaItemInput,
  ListQuery,
  MediaItemDetail,
  MediaItemList,
  MutationResult,
  UpdateMediaItemInput,
} from '../types/library'

/** Reads a page of library entries through the Rust backend. */
export function listMediaItems(
  query?: ListQuery | null,
): Promise<MediaItemList> {
  return invokeCommand('list_media_items', { query: query ?? null })
}

/** Reads one library entry with its type-specific detail. */
export function getMediaItem(id: string): Promise<MediaItemDetail> {
  return invokeCommand('get_media_item', { input: { id } })
}

/** Creates a library entry. Local files and metadata are not required. */
export function createMediaItem(
  input: CreateMediaItemInput,
): Promise<MediaItemDetail> {
  return invokeCommand('create_media_item', { input })
}

/** Applies a partial update; omitted fields keep their current value. */
export function updateMediaItem(
  input: UpdateMediaItemInput,
): Promise<MediaItemDetail> {
  return invokeCommand('update_media_item', { input })
}

/** Deletes a library entry without touching its original media files. */
export function deleteMediaItem(id: string): Promise<MutationResult> {
  return invokeCommand('delete_media_item', { input: { id } })
}
