export function AppFooter() {
  return (
    <footer className="text-center pt-6 pb-2 text-[11px]" style={{ color: '#BBBBBB' }}>
      <a
        href="https://www.kapruka.com/shop/home-faq"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-foreground"
      >
        FAQ
      </a>
      {' | '}
      <a
        href="https://www.kapruka.com/shop/returns-refunds-and-other-policies-of-kapruka/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-foreground"
      >
        Policies
      </a>
      {' | '}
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
