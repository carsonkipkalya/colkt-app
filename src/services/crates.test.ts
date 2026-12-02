import { beforeEach, describe, expect, it, vi } from 'vitest'
import { invokeCommand } from './ipc'
import {
  addToCrate,
  createCrate,
  deleteCrate,
  listCrateItems,
  listCrates,
  removeFromCrate,
  updateCrate,
} from './crates'

vi.mock('./ipc', () => ({
  invokeCommand: vi.fn(),
}))

const mockedInvokeCommand = vi.mocked(invokeCommand)

describe('crate service', () => {
  beforeEach(() => {
    mockedInvokeCommand.mockReset()
    mockedInvokeCommand.mockResolvedValue({} as never)
  })

  it('lists crates without arguments', async () => {
    await listCrates()

    expect(mockedInvokeCommand).toHaveBeenCalledWith('list_crates')
  })

  it('sends create and update payloads as input objects', async () => {
    const createInput = {
      name: 'Rainy Sunday',
      description: null,
      allowedMediaTypes: ['movie' as const],
    }
    const updateInput = {
      id: 'crate_1',
      name: 'Rainy Sunday, revisited',
    }

    await createCrate(createInput)
    await updateCrate(updateInput)

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(1, 'create_crate', {
      input: createInput,
    })
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(2, 'update_crate', {
      input: updateInput,
    })
  })

  it('wraps identifiers for delete and item listing', async () => {
    await deleteCrate('crate_1')
    await listCrateItems('crate_1')

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(1, 'delete_crate', {
      input: { id: 'crate_1' },
    })
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(2, 'list_crate_items', {
      input: { crateId: 'crate_1' },
    })
  })

  it('sends both identifiers when changing membership', async () => {
    await addToCrate('crate_1', 'med_1')
    await removeFromCrate('crate_1', 'med_1')

    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(1, 'add_to_crate', {
      input: { crateId: 'crate_1', mediaItemId: 'med_1' },
    })
    expect(mockedInvokeCommand).toHaveBeenNthCalledWith(
      2,
      'remove_from_crate',
      { input: { crateId: 'crate_1', mediaItemId: 'med_1' } },
    )
  })
})
