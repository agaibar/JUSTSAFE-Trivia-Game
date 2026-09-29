import AppShell from '@/components/layout/AppShell'
import WelcomeView from '@/components/views/WelcomeView'

function App() {
  // Placeholder: Start will be connected to the game engine in a later phase.
  const handleStart = () => {}

  return (
    <AppShell>
      <WelcomeView onStart={handleStart} />
    </AppShell>
  )
}

export default App
