import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Field, Modal, TextInput } from '../ui'

interface Props {
  onCreate: (name: string) => Promise<void> | void
  onClose: () => void
}

export default function CreateBoardModal({ onCreate, onClose }: Props) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    await onCreate(name.trim())
    setBusy(false)
  }

  return (
    <Modal title="Create board" onClose={onClose} onSubmit={(e) => void submit(e)} small>
      <Field label="Board name">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Product Roadmap" maxLength={60} required />
      </Field>
      <div className="modal-actions modal-actions-end">
        <div className="primary-actions">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !name.trim()}>
            Create
          </Button>
        </div>
      </div>
    </Modal>
  )
}
