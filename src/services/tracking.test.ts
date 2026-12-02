import { beforeEach, describe, expect, it, vi } from 'vitest'
import { invokeCommand } from './ipc'
import {
  getShowProgress,
  listTrackedItems,
  updateBookTracking,
  updateEpisodeTracking,
  updateMovieTracking,
  updateShowTracking,
} from './tracking'

vi.mock('./ipc', () => ({
  invokeCommand: vi.fn(),
}))

const mockedInvokeCommand = vi.mocked(invokeCommand)

describe('tracking service', () => {
  beforeEach(() => {
    mockedInvokeCommand.mockReset()
    mockedInvokeCommand.mockResolvedValue({} as never)
  })

  it('lists tracked items without arguments', async () => {
    await listTrackedItems()

    expect(mockedInvokeCommand).toHaveBeenCalledWith('list_tracked_items')
  })

  it('sends partial movie tracking updates as input objects', async () => {
    const input = {
      mediaItemId: 'med_1',
      status: 'watching' as const,
      playbackSeconds: 1_200,
      rating10: null,
    }

    await updateMovieTracking(input)

    expect(mockedInvokeCommand).toHaveBeenCalledWith('update_movie_tracking', {
      input,
    })
  })

  it('sends show, book, and episode updates unchanged', async () => {
    const show = { mediaItemId: 'med_2', status: 'completed' as const }
    const book = {
      mediaItemId: 'med_3',
      status: 'reading' as const,
      progressPercent: 42.5,
      formatKind: 'digital' as const,
    }
    const episode = {
      episodeId: 'ep_1',
      watched: true,
      playbackSeconds: 0,
    }

    await updateShowTracking(show)
    await updateBookTracking(book)
    await updateEpisodeTracking(episode)

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      1,
      'update_show_tracking',
      { input: show },
    )
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      2,
      'update_book_tracking',
      { input: book },
    )
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      3,
      'update_episode_tracking',
      { input: episode },
    )
  })

  it('wraps the show identifier when reading progress', async () => {
    await getShowProgress('med_show')

    expect(mockedInvokeCommand).toHaveBeenCalledWith('get_show_progress', {
      input: { id: 'med_show' },
    })
  })
})
