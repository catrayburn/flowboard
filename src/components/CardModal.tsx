import { useState } from 'react'
import type { FormEvent } from 'react'
import { COLUMNS, PRIORITIES } from '../types'
import type { CardData, CardInput, Priority, Status } from '../types'
import { Button, Field, Modal, Select, TextInput, Textarea } from '../ui'

interface Props {
  card: CardData | null // null = create
  defaultStatus: Status
  onSave: (input: CardInput) => void
  onDelete?: () => void
  onClose: () => void
}

export default function CardModal({ card, defaultStatus, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [assignee, setAssignee] = useState(card?.assignee ?? '')
  const [priority, setPriority] = useState<Priority>(card?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(card?.dueDate ?? '')
  const [status, setStatus] = useState<Status>(card?.status ?? defaultStatus)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave({ title: title.trim(), description: description.trim(), assignee: assignee.trim(), priority, dueDate, status })
  }

  return (
    <Modal title="Card" onClose={onClose} onSubmit={submit}>
      <div className="modal-body">
        <Field label="Name">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter card name..." maxLength={200} required />
        </Field>
        <Field label="Description" labelStyle="muted-upper">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add a description..." maxLength={5000} />
        </Field>
        <Field label="Assignee" labelStyle="muted-upper">
          <TextInput value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Who's this for?" maxLength={100} />
        </Field>
        <div className="form-row">
          <Field label="Column" labelStyle="muted-upper">
            <Select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {COLUMNS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" labelStyle="muted-upper">
            <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Due Date" labelStyle="muted-upper">
          <TextInput type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
        <div className={`modal-actions${onDelete ? '' : ' modal-actions-end'}`}>
          {onDelete && (
            <Button variant="danger-text" onClick={onDelete}>
              Delete card
            </Button>
          )}
          <div className="primary-actions">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
