/** Telas de acesso: tela cheia, sem cabeçalho nem rodapé do site. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="conteudo" className="relative min-h-svh bg-void">
      {children}
    </main>
  );
}
