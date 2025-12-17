import React from 'react'
import './Toggle.css'

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

const Toggle: React.FC<ToggleProps> = ({ checked, onChange }) => {
  const handleCheckboxChange = () => {
    onChange(!checked)
  }

  return (
    <label className='toggle-container'>
      <div className='toggle-wrapper'>
        <input
          type='checkbox'
          checked={checked}
          onChange={handleCheckboxChange}
          className='toggle-input'
        />
        <div className={`toggle-background ${checked ? 'toggle-checked' : ''}`}></div>
        <div className={`toggle-dot ${checked ? 'toggle-dot-checked' : ''}`}></div>
      </div>
    </label>
  )
}

export default Toggle