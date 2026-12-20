export default function PlayBtn({ id, onClick, showAlways = false, active, backgroundColor }) {

  const handleClick = (e) => {
    e.stopPropagation()
    if (onClick) onClick()
  }

  return (
    <div id={id}
      className={`playBtn group select-none px-2 rounded-md cursor-pointer text-text-muted 
                hover:text-text-secondary hover:bg-bg-base
                ${backgroundColor ? backgroundColor : ''}
                ${showAlways ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
      onClick={(e) => handleClick(e)}>
      <svg viewBox='0 0 24 24' className='size-4 my-1 group-hover:drop-shadow-glow-accent hover:scale-125 transition-transform'
        fill='none' stroke='currentColor' strokeWidth='2' strokeLinejoin='round' strokeLinecap='round' aria-hidden='true'>
        <path d={active ? 'M9 5v14M15 5v14' : 'M7 4.5 19 12 7 19.5z'} />
      </svg>
    </div>
  )
}
