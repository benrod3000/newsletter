import { createRoot } from 'react-dom/client'
import RejoinEmail from '../../src/components/RejoinEmail'

const scenario = location.hash.slice(1)
window.actions = []
createRoot(document.getElementById('root')).render(
  <RejoinEmail sender="Los Angeles Record Club" review={scenario !== 'request'}
    requestLink={async () => {
      window.actions.push('requested')
      return 'accepted'
    }}
    confirmEmail={async choice => {
      window.actions.push(choice)
      if (scenario === 'error') throw new Error('Synthetic failure')
      if (scenario === 'slow') return new Promise(resolve => { window.finish = resolve })
      return scenario === 'invalid' ? 'invalid' : 'confirmed'
    }} />
)
