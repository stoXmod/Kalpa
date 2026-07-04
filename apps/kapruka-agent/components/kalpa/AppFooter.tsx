export function AppFooter() {
  return (
    <footer className="text-center pt-6 pb-2 text-[11px]" style={{ color: '#BBBBBB' }}>
      Kalpa v{process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0'} · built for Kapruka · with 🌳 by{' '}
      <a
        href="https://www.nishara.me"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-foreground"
      >
        stoXmod
      </a>
    </footer>
  )
}
