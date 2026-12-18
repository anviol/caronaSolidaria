export type Direction = "ida" | "volta"; // ida = casa -> Fundep (manhã) | volta = Fundep -> destino (saída)

export interface User {
  id: string; name: string; email: string; phone: string;
  pass: string;              // hash scrypt; vazio = conta sem senha (só Google/Microsoft)
  admin: boolean; createdAt: string; consentAt?: string;
  msSub?: string;            // identidade Microsoft (tid:oid)
  googleSub?: string;        // identidade Google (sub)
  emailVerifiedAt?: string;  // quando o e-mail foi confirmado por um provedor (Google)
  sv?: number;               // versão da sessão: sobe para derrubar as sessões abertas
}
export interface Ride {
  id: string; driverId: string; direction: Direction; date: string; time: string;
  place: string;            // ida: ponto de partida | volta: destino final
  stops: string[];          // paradas no caminho
  days?: number[];          // carona repetida: dias da semana (0=dom … 6=sáb), a partir de `date`. Vazio = só em `date`
  seats: number; car: string; notes: string; status: "open" | "cancelled"; createdAt: string;
}
export interface Demand {
  id: string; riderId: string; direction: Direction; date: string; time: string; flex: number;
  place: string; notes: string; status: "open" | "matched" | "cancelled"; createdAt: string;
}
export interface Application {
  id: string; rideId: string; demandId: string; riderId: string; driverId: string; place: string; message: string;
  date?: string;            // dia da carona (vale para caronas repetidas). Antigas: usar a data da carona
  score: number; status: "pending" | "accepted" | "rejected" | "cancelled"; createdAt: string; updatedAt: string;
}
export interface LogEntry {
  id: string; ts: string; actorId: string; actorName: string; action: string; entity: string; entityId: string; details: string; ip: string;
}
