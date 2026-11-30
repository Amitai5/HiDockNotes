// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { OptionalSearchSetup, SemanticSearchSettings } from '../SemanticSearchSettings'
import { EMPTY_SEMANTIC_STATE } from '../../shared/semantic-search'
import type { ElectronAPI } from '../../shared/contracts'

beforeEach(() => {
  window.electronAPI = {
    library: { onChanged: vi.fn(() => vi.fn()) },
    semanticSearch: { state: vi.fn(async () => ({ ...EMPTY_SEMANTIC_STATE })), onState: vi.fn(() => vi.fn()), enable: vi.fn(async () => ({ ...EMPTY_SEMANTIC_STATE, enabled: true, phase: 'downloading' })), disable: vi.fn(async () => ({ ...EMPTY_SEMANTIC_STATE })), dismissSetup: vi.fn(async () => undefined), removeModel: vi.fn(async () => ({ ...EMPTY_SEMANTIC_STATE })) }
  } as unknown as ElectronAPI
})
afterEach(cleanup)
describe('optional meaning search controls', () => {
  it('makes the first-run model download opt-in and allows skipping', async () => {
    render(<OptionalSearchSetup />)
    expect(await screen.findByText('Optional: search by meaning')).toBeVisible()
    expect(window.electronAPI.semanticSearch.enable).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(window.electronAPI.semanticSearch.dismissSetup).toHaveBeenCalledOnce()
    expect(window.electronAPI.semanticSearch.enable).not.toHaveBeenCalled()
  })
  it('starts a model download only when the user chooses to enable it', async () => {
    render(<SemanticSearchSettings />)
    expect(screen.getByRole('switch', { name: 'Local meaning search' })).not.toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Download & enable' }))
    await waitFor(() => expect(window.electronAPI.semanticSearch.enable).toHaveBeenCalledOnce())
  })
  it('requires confirmation before removing a downloaded model', async () => {
    vi.mocked(window.electronAPI.semanticSearch.state).mockResolvedValue({ ...EMPTY_SEMANTIC_STATE, modelReady: true, enabled: true, phase: 'ready' })
    render(<SemanticSearchSettings />)
    fireEvent.click(await screen.findByRole('button', { name: 'Remove model' }))
    expect(window.electronAPI.semanticSearch.removeModel).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Remove model' }))
    await waitFor(() => expect(window.electronAPI.semanticSearch.removeModel).toHaveBeenCalledWith(true))
  })
})
