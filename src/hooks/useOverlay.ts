import { useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";

/**
 * Janela ligada ao endereço (?item=… ou ?sacola=1).
 * O botão voltar do celular fecha a janela, e o link de um produto pode ser compartilhado.
 */
export function useOverlay(param: string) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const value = params.get(param);

  const open = useCallback(
    (next: string) => navigate({ search: `?${param}=${encodeURIComponent(next)}` }, { state: { overlay: true }, preventScrollReset: true }),
    [navigate, param],
  );
  const close = useCallback(() => {
    if (location.state?.overlay) navigate(-1);
    else navigate({ search: "" }, { replace: true, preventScrollReset: true });
  }, [navigate, location.state]);

  return { value, open, close };
}
