import upload from '../assets/icons/upload.svg'
import plusMuted from '../assets/icons/plus-muted.svg'
import plusWhite from '../assets/icons/plus-white.svg'
import logo from '../assets/icons/logo.svg'
import chevron from '../assets/icons/chevron.svg'
import close from '../assets/icons/close.svg'
import checkSuccess from '../assets/icons/check-success.svg'
import alertDanger from '../assets/icons/alert-danger.svg'

const ICONS = {
  upload: { src: upload, size: 24 },
  plus: { src: plusMuted, size: 16 },
  'plus-white': { src: plusWhite, size: 16 },
  logo: { src: logo, size: 20 },
  chevron: { src: chevron, size: 16 },
  close: { src: close, size: 12 },
  'check-success': { src: checkSuccess, size: 16 },
  'alert-danger': { src: alertDanger, size: 16 },
} as const

export type IconName = keyof typeof ICONS

export function Icon({ name, size }: { name: IconName; size?: number }) {
  const icon = ICONS[name]
  const s = size ?? icon.size
  return <img className="icon" src={icon.src} width={s} height={s} alt="" />
}
