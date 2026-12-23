import Modal from './Modal'

// Confirmation Modal
export default function ConfirmModal({
    title = 'are you sure?',
    message,
    confirmLabel = 'Delete',
    cancelLabel = 'Keep it',
    alternatives = [], // [{ label, onClick }]
    danger = true,
    onConfirm,
    onCancel,
}) {
    return (
        <Modal title={title} onClose={onCancel} width='w-120'>
            <p className='mb-4 text-sm'>{message}</p>
            <div className='flex flex-wrap justify-end gap-2'>
                <button type='button' className='softButton min-w-24' onClick={onCancel}>
                    {cancelLabel}
                </button>
                {alternatives.map(({ label, onClick }) =>
                    <button key={label} type='button' className='softButton min-w-24' onClick={onClick}>
                        {label}
                    </button>)}
                <button type='button' className={`softButton min-w-24 ${danger ? 'text-failure' : 'text-accent-primary'}`} onClick={onConfirm}>
                    {confirmLabel}
                </button>
            </div>
        </Modal>
    )
}
