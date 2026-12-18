import GoogleButton from "./GoogleButton";
import MicrosoftButton from "./MicrosoftButton";
import { googleEnabled } from "@/lib/google";
import { msEnabled } from "@/lib/microsoft";

/** Botões de login externo + divisória. Some por inteiro quando nenhum provedor está configurado. */
export default function SocialLogin({ signup = false }: { signup?: boolean }) {
  if (!googleEnabled() && !msEnabled()) return null;
  return (
    <div className="social">
      <GoogleButton label={signup ? "Inscrever-se com o Google" : "Fazer login com o Google"} />
      <MicrosoftButton label={signup ? "Cadastrar com Microsoft" : "Entrar com Microsoft"} />
      <p className="mut" style={{ textAlign: "center", margin: "4px 0 0" }}>ou use e-mail e senha abaixo</p>
    </div>
  );
}
