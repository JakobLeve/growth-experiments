import type { Lang } from "./routes";

export interface HomeSection { title: string; text: string }
export interface HomeCard { title: string; text: string; note?: string }

/** Why the payment reminder was stopped: shown on its tool page; the home card only carries the "ended" tag. */
export interface KilledNote { title: string; intro: string; reasons: [string, string][] }

export interface HomeStrings {
  reminderKilled: KilledNote;
  metaTitle: string; titleBold: string; titleLight: string; titleItalic?: string; sub: string;
  open: string; ended: string; caseLink: string;
  italy: HomeSection; spain: HomeSection; earlier: HomeSection;
  cigo: HomeCard; verifactu: HomeCard; quote: HomeCard; reminder: HomeCard;
}

const de: HomeStrings = {
  reminderKilled: {
    title: "Warum gestoppt",
    intro: "Gebaut, live geschaltet, Logik getestet, dann gestoppt. Gesucht wird danach, aber die Rechnung geht nicht auf:",
    reasons: [
      ["Kein eigener Wert vor der E-Mail.", "Ein allgemeiner Chatbot schreibt denselben Brief in 20 Sekunden."],
      ["Fern vom Kern.", "Zahlungsverzug liegt weit weg von Angebot, Planung und Rechnung, also von dem, was die Software verkauft."],
      ["Einmaliger Bedarf.", "CIGO kommt mit jedem Monat schlechten Wetters wieder, ein Mahnbrief nicht."],
    ],
  },
  metaTitle: "KI-Werkzeuge für das Handwerk in Südeuropa",
  titleBold: "Kostenlose KI-Werkzeuge",
  titleLight: "für das Handwerk",
  titleItalic: "in Südeuropa",
  sub: "Experimente aus einer GTM-Fallstudie: Jedes Werkzeug löst vor der Anmeldung eine echte Pflicht im jeweiligen Land und misst, ob Betriebe dafür ihre E-Mail geben.",
  open: "Werkzeug öffnen",
  ended: "Als Experiment beendet",
  caseLink: "Wie die Experimente aufgebaut sind",
  italy: { title: "Kurzarbeitergeld", text: "Regen, Frost oder Hitze haben die Baustelle in Italien gestoppt? Prüf die Ausfalltage und schreib den Bericht für das Kurzarbeitergeld." },
  spain: { title: "Rechnungen", text: "Ab 2027 müssen Rechnungsprogramme in Spanien die neuen VeriFactu-Regeln erfüllen. Prüf, ob dich das trifft und was auf deiner Rechnung fehlt." },
  earlier: { title: "Angebot und Zahlung", text: "Lass dein Angebot bewerten, bevor es rausgeht. Der Mahnbrief ist als Experiment beendet, die Gründe stehen auf seiner Seite." },
  cigo: { title: "CIGO-Wetterbericht", text: "Gemeinde wählen, Ausfalltage antippen, Arbeit in einem Satz beschreiben. Ampel je Tag nach den INPS-Schwellen, Bericht auf Italienisch." },
  verifactu: { title: "VeriFactu-Check", text: "Vier Antworten und ein Rechnungsfoto. Ergebnis mit Stichtag laut Amtsblatt, Hinweis auf die kostenlose Anwendung der Steuerbehörde und Umstiegsplan." },
  quote: { title: "Angebots-Check", text: "Foto eines Angebots, in 30 Sekunden eine Note und eine Liste, was du verbessern kannst." },
  reminder: { title: "Mahnbrief", text: "Brief mit Verzugszinsen in drei Stufen, von der freundlichen Erinnerung bis zur letzten Frist.", note: "ended" },
};

const en: HomeStrings = {
  reminderKilled: {
    title: "Why it was stopped",
    intro: "Built, live, logic tested, then stopped. People do search for it, but the numbers don't hold:",
    reasons: [
      ["No unique value behind the email.", "A general chatbot writes the same letter in 20 seconds."],
      ["Far from the core.", "Late payment is far from quotes, planning and invoicing, which is what the software sells."],
      ["One-off need.", "CIGO comes back with every month of bad weather. A reminder doesn't."],
    ],
  },
  metaTitle: "AI tools for trade businesses in southern Europe",
  titleBold: "Free AI tools",
  titleLight: "for trade businesses",
  titleItalic: "in southern Europe",
  sub: "Experiments from a GTM case study: each tool solves a real local obligation before signup and measures whether businesses leave their email for it.",
  open: "Open tool",
  ended: "Ended as an experiment",
  caseLink: "How the experiments are built",
  italy: { title: "Short-time work pay", text: "Rain, frost or heat stopped your site in Italy? Check the lost days and write the report for short-time work pay." },
  spain: { title: "Invoices", text: "From 2027, invoicing software in Spain must follow the new VeriFactu rules. Check whether this applies to you and what your invoice is missing." },
  earlier: { title: "Quotes and payment", text: "Get your quote rated before it goes out. The payment reminder ended as an experiment; the reasons are on its page." },
  cigo: { title: "CIGO weather report", text: "Pick the municipality, tap the lost days, describe the work in one sentence. Traffic light per day against the INPS thresholds, report in Italian." },
  verifactu: { title: "VeriFactu check", text: "Four answers and an invoice photo. Deadline from the official gazette, a pointer to the tax agency's free app and a switch plan." },
  quote: { title: "Quote check", text: "Photo of a quote, in 30 seconds a score and a list of what to improve." },
  reminder: { title: "Payment reminder", text: "Letter with late interest in three steps, from a friendly nudge to the final deadline.", note: "ended" },
};

const it: HomeStrings = {
  reminderKilled: {
    title: "Perché è stato fermato",
    intro: "Costruito, pubblicato, logica testata, poi fermato. La ricerca esiste, ma i conti non tornano:",
    reasons: [
      ["Nessun valore proprio prima dell'email.", "Un chatbot generico scrive la stessa lettera in 20 secondi."],
      ["Lontano dal cuore.", "Il ritardo nei pagamenti è lontano da preventivi, pianificazione e fatture, cioè da ciò che vende il software."],
      ["Bisogno occasionale.", "La CIGO torna con ogni mese di maltempo, un sollecito no."],
    ],
  },
  metaTitle: "Strumenti IA per le imprese edili",
  titleBold: "Strumenti IA gratuiti",
  titleLight: "per artigiani e imprese edili",
  sub: "Esperimenti da un caso di studio GTM: ogni strumento risolve un obbligo reale prima della registrazione e misura se le imprese lasciano la loro email.",
  open: "Apri lo strumento",
  ended: "Esperimento concluso",
  caseLink: "Come sono costruiti gli esperimenti (in inglese)",
  italy: { title: "Cassa integrazione", text: "Pioggia, gelo o caldo hanno fermato il cantiere? Controlla i giorni persi e scrivi la relazione per la cassa integrazione." },
  spain: { title: "Fatture in Spagna", text: "Dal 2027 i programmi di fatturazione in Spagna devono rispettare le nuove regole VeriFactu. Verifica se ti riguarda e cosa manca nella fattura." },
  earlier: { title: "Preventivi e pagamenti", text: "Fai valutare il tuo preventivo prima di inviarlo. Il sollecito è stato chiuso come esperimento, i motivi sono sulla sua pagina." },
  cigo: { title: "Relazione CIGO meteo", text: "Scegli il comune, tocca i giorni persi, descrivi il lavoro in una frase. Esito per giorno secondo le soglie INPS e relazione pronta." },
  verifactu: { title: "Check VeriFactu", text: "Quattro risposte e una foto della fattura. Scadenza dalla Gazzetta ufficiale spagnola, app gratuita dell'Agenzia delle entrate spagnola e piano." },
  quote: { title: "Controllo preventivo", text: "Foto di un preventivo, in 30 secondi un voto e un elenco di cosa migliorare." },
  reminder: { title: "Sollecito di pagamento", text: "Lettera con interessi di mora in tre livelli, dal promemoria gentile all'ultimo termine.", note: "ended" },
};

const es: HomeStrings = {
  reminderKilled: {
    title: "Por qué se paró",
    intro: "Construida, publicada, lógica probada y luego parada. La búsqueda existe, pero las cuentas no salen:",
    reasons: [
      ["Ningún valor propio antes del email.", "Un chatbot general escribe la misma carta en 20 segundos."],
      ["Lejos del núcleo.", "El impago queda lejos de presupuestos, planificación y facturas, que es lo que vende el software."],
      ["Necesidad puntual.", "La CIGO vuelve con cada mes de mal tiempo, una reclamación no."],
    ],
  },
  metaTitle: "Herramientas IA para empresas de reformas y obras",
  titleBold: "Herramientas IA gratis",
  titleLight: "para empresas de reformas y obras",
  sub: "Experimentos de un caso de estudio GTM: cada herramienta resuelve una obligación real antes del registro y mide si las empresas dejan su email.",
  open: "Abrir herramienta",
  ended: "Experimento terminado",
  caseLink: "Cómo están construidos los experimentos (en inglés)",
  italy: { title: "Paro por lluvia en Italia", text: "¿Lluvia, helada o calor pararon una obra en Italia? Comprueba los días perdidos y redacta el informe para el INPS." },
  spain: { title: "Facturas", text: "Desde 2027 los programas de facturación deben cumplir las nuevas reglas de VeriFactu. Comprueba si te afecta y qué falta en tu factura." },
  earlier: { title: "Presupuestos y cobros", text: "Haz que valoren tu presupuesto antes de enviarlo. La reclamación de pago terminó como experimento, los motivos están en su página." },
  cigo: { title: "Informe CIGO (Italia)", text: "Elige el municipio, toca los días perdidos, describe el trabajo en una frase. Resultado por día según los umbrales del INPS e informe en italiano." },
  verifactu: { title: "Comprobador VeriFactu", text: "Cuatro respuestas y una foto de tu factura. Fecha según el BOE, la aplicación gratuita de la AEAT y tu plan." },
  quote: { title: "Revisión de presupuesto", text: "Foto de un presupuesto, en 30 segundos una nota y una lista de qué mejorar." },
  reminder: { title: "Reclamación de pago", text: "Carta con intereses de demora en tres niveles, del aviso amable al último plazo.", note: "ended" },
};

export const HOME_STRINGS: Record<Lang, HomeStrings> = { de, en, it, es };
