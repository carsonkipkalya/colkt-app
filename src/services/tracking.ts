import { invokeCommand } from './ipc'
import type {
  BookTracking,
  BookTrackingPatch,
  EpisodeTracking,
  EpisodeTrackingPatch,
  MovieTracking,
  MovieTrackingPatch,
  ShowProgress,
  ShowTracking,
  ShowTrackingPatch,
  TrackedItemList,
} from '../types/tracking'

/** Reads every library entry that has a tracking row. */
export function listTrackedItems(): Promise<TrackedItemList> {
  return invokeCommand('list_tracked_items')
}

export function updateMovieTracking(
  input: MovieTrackingPatch,
): Promise<MovieTracking> {
  return invokeCommand('update_movie_tracking', { input })
}

export function updateShowTracking(
  input: ShowTrackingPatch,
): Promise<ShowTracking> {
  return invokeCommand('update_show_tracking', { input })
}

export function updateBookTracking(
  input: BookTrackingPatch,
): Promise<BookTracking> {
  return invokeCommand('update_book_tracking', { input })
}

export function updateEpisodeTracking(
  input: EpisodeTrackingPatch,
): Promise<EpisodeTracking> {
  return invokeCommand('update_episode_tracking', { input })
}

export function getShowProgress(id: string): Promise<ShowProgress> {
  return invokeCommand('get_show_progress', { input: { id } })
}
