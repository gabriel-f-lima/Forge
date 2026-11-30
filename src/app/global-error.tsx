"use client";

/**
 * Último recurso: erro no próprio layout raiz. Substitui a página inteira, então traz
 * o próprio <html> e estilos mínimos (o CSS do site pode não ter carregado).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#030403", color: "#f4f7f5", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 520, padding: 24 }}>
          <p style={{ color: "#8b958f", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" }}>FORGE · erro</p>
          <h1 style={{ fontSize: 28, lineHeight: 1.2, margin: "12px 0" }}>Não foi possível abrir a FORGE agora.</h1>
          <p style={{ color: "#b9c1bc", lineHeight: 1.6 }}>
            Tente de novo em instantes. Se continuar, escreva para contato@forgebuild.com.br{error.digest ? ` com o código ${error.digest}` : ""}.
          </p>
          <button type="button" onClick={reset} style={{ marginTop: 16, height: 44, padding: "0 20px", background: "#2dff85", color: "#030403", border: 0, fontWeight: 600, cursor: "pointer" }}>
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
