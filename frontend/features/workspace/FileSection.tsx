'use client'
import { useState } from 'react'
import { FileCode2, Plus, Trash2, X } from 'lucide-react'
import type { ProjectContent, SourceFile } from '../project/types'
import { cleanToken, fileNameError } from '@/lib/text'
import { ConfirmButton } from './ConfirmButton'

/** The project's files: open, add, rename and delete, with the reason shown next to the field when a name is refused. */
export function FileSection({ draft, activeFile, onOpen, onChange }: { draft: ProjectContent | null; activeFile: string | undefined; onOpen: (name: string) => void; onChange: (files: SourceFile[], active: string) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [tried, setTried] = useState(false)
  const files = draft?.files ?? []
  const names = files.map(file => file.name)
  const addProblem = fileNameError(name, names)
  const renameProblem = fileNameError(name, names.filter(n => n !== activeFile))
  const close = () => { setOpen(false); setName(''); setTried(false) }

  const add = (event: React.FormEvent) => {
    event.preventDefault(); setTried(true)
    if (addProblem) return
    onChange([...files, { name, content: '', type: /\.(md|txt)$/.test(name) ? 'doc' : 'code' }], name); close()
  }
  const rename = () => {
    setTried(true)
    if (renameProblem || !activeFile || name === activeFile) return
    onChange(files.map(file => file.name === activeFile ? { ...file, name } : file), name); close()
  }
  const remove = () => {
    const rest = files.filter(file => file.name !== activeFile)
    onChange(rest, rest[0].name); close()
  }

  return <div className="rail-section file-section">
    <div className="rail-heading"><span>Files</span><button type="button" className="icon-button" aria-label="Add or Manage Files" title="Add or Manage Files" aria-expanded={open} disabled={!draft} onClick={() => open ? close() : setOpen(true)}>{open ? <X size={16} /> : <Plus size={16} />}</button></div>
    {files.map(file => <button type="button" key={file.name} className={`file-item ${activeFile === file.name ? 'active' : ''}`} aria-current={activeFile === file.name ? 'true' : undefined} title={file.name} onClick={() => onOpen(file.name)}><FileCode2 size={15} /><span>{file.name}</span></button>)}
    {open && draft && activeFile && <>
      <form className="file-form" onSubmit={add} noValidate onKeyDown={event => { if (event.key === 'Escape') close() }}>
        <label className="field"><span>File Name</span><input autoFocus aria-label="New file name" placeholder="helper.h" maxLength={100} spellCheck={false} autoCapitalize="none" value={name} aria-invalid={tried && !!addProblem} onChange={event => { setName(cleanToken(event.target.value)); setTried(false) }} /></label>
        {tried && addProblem && <span className="field-error" role="alert">{addProblem}</span>}
        <button type="submit"><Plus size={14} />Add File</button>
      </form>
      <div className="file-actions">
        <button type="button" disabled={!name || name === activeFile} onClick={rename}>Rename {activeFile}</button>
        <ConfirmButton label="Delete File" confirmLabel="Confirm Delete" accessibleName={activeFile} icon={<Trash2 size={14} />} disabled={files.length < 2} onConfirm={remove} />
        {files.length < 2 && <span className="field-hint">A project needs at least one file.</span>}
      </div>
    </>}
  </div>
}
