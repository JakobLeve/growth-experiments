import type { Lang, Tool } from "./routes";

/**
 * Questions and answers under each tool. Every fact here is also in the code with its source:
 * thresholds in lib/cigo.ts, deadlines in lib/verifactu.ts, rates in lib/rates.ts, data flows in
 * pages/[lang]/privacy.astro. Change both places together.
 */
export interface Faq { q: string; a: string }

export const FAQ_TITLE: Record<Lang, string> = { de: "Häufige Fragen", en: "Frequently asked questions", it: "Domande frequenti", es: "Preguntas frecuentes" };
export const MORE_TITLE: Record<Lang, string> = { de: "Weitere Werkzeuge", en: "More tools", it: "Altri strumenti", es: "Más herramientas" };
export const ALL_TOOLS: Record<Lang, string> = { de: "Alle Experimente", en: "All experiments", it: "Tutti gli esperimenti", es: "Todos los experimentos" };

export const FAQ: Record<Tool, Partial<Record<Lang, Faq[]>>> = {
  cigo_report: {
    de: [
      { q: "Was ist die CIGO bei Wetterereignissen?", a: "Die Cassa integrazione guadagni ordinaria (CIGO) ist das italienische Kurzarbeitergeld. Sie zahlt einen Teil des Lohns, wenn die Arbeit vorübergehend ruht, etwa weil Regen, Frost, Wind oder Hitze die Baustelle stoppen. Der Betrieb beantragt sie bei der INPS und legt einen technischen Bericht (relazione tecnica) bei. Diesen Bericht schreibt das Werkzeug." },
      { q: "Ab wie viel Regen zählt ein Tag?", a: "Das hängt von der Arbeit ab. Wir rechnen mit dem Regen in der Arbeitszeit von 7 bis 17 Uhr: Ausbau (Putz, Anstrich, Böden, Abdichtung) ab 1 mm, Erdarbeiten und Straßenbau ab 1,5 mm, Rohbau (Mauerwerk, Beton, Dach) ab 3 mm. Dazu Frost von 0 °C oder kälter bis 10 Uhr, Wind ab 30 Knoten und Hitze über 35 °C, gemessen oder gefühlt. Quellen: INPS-Circolare 139/2016 und INPS-Messaggio 1856/2017." },
      { q: "Bekomme ich mehr Geld, wenn ich mehr Tage einreiche?", a: "Nur für Tage, an denen die Arbeit wirklich stand oder verkürzt wurde. Die CIGO zahlt rund 80 % des Lohns für die ausgefallenen Stunden, bis zu einem Höchstbetrag. Ein Tag, an dem gearbeitet wurde, bringt nichts. Der Bericht ist außerdem eine förmliche Erklärung nach D.P.R. 445/2000, falsche Angaben sind strafbar." },
      { q: "Bis wann muss der Antrag bei der INPS sein?", a: "Bis zum Ende des Monats, der auf den Monat folgt, in dem die Aussetzung begann (D.Lgs. 148/2015 Art. 15). Ein Ausfall am 12. November muss also bis zum 31. Dezember eingereicht sein. Das Werkzeug zeigt die Frist zu deiner Auswahl an." },
      { q: "Woher kommen die Wetterwerte?", a: "Aus dem Wettermodell von Open-Meteo, Stunde für Stunde für die gewählte Gemeinde. Das ist keine Messstation. Die INPS prüft mit eigenen Wetterberichten, das Ergebnis ist also eine Schätzung und keine Genehmigung." },
      { q: "Was passiert mit meinen Angaben?", a: "Die Gemeinde geht an Open-Meteo, dein Satz zur Arbeit einmal an das KI-Modell. Wir speichern beides nicht. Nur wenn du das Ergebnis mit deiner E-Mail-Adresse freischaltest, speichern wir die Adresse, um dir das Ergebnis zu schicken. Details stehen in der Datenschutzerklärung." },
    ],
    en: [
      { q: "What is CIGO for weather events?", a: "Cassa integrazione guadagni ordinaria (CIGO) is Italy's short-time work pay. It covers part of the wages when work stops for a while, for example because rain, frost, wind or heat halt the site. The business applies to INPS and attaches a technical report (relazione tecnica). This tool writes that report." },
      { q: "How much rain makes a day count?", a: "It depends on the work. We use the rain during working hours, 7:00 to 17:00: finishing work (plaster, painting, flooring, waterproofing) from 1 mm, earthworks and road works from 1.5 mm, building works (masonry, concrete, roofs) from 3 mm. Also frost of 0 °C or below until 10:00, wind from 30 knots and heat above 35 °C, real or perceived. Sources: INPS Circolare 139/2016 and INPS Messaggio 1856/2017." },
      { q: "Do I get more money if I claim more days?", a: "Only for days on which work really stopped or was cut back. CIGO pays about 80 % of pay for the hours not worked, up to a cap. A day on which you worked brings nothing. The report is also a formal declaration under D.P.R. 445/2000, so false statements are a criminal offence." },
      { q: "When is the deadline?", a: "The end of the month after the month in which the suspension began (D.Lgs. 148/2015 art. 15). A stop on 12 November must be filed by 31 December. The tool shows the deadline for your selection." },
      { q: "Where do the weather values come from?", a: "From the Open-Meteo weather model, hour by hour for the chosen municipality. It is not a weather station. INPS checks with its own bulletins, so the result is an estimate, not an approval." },
      { q: "What happens to my data?", a: "The municipality goes to Open-Meteo and your work sentence goes once to the AI model. We store neither. Only if you unlock the result with your email do we keep the address to send you the result. Details are in the privacy notice." },
    ],
    it: [
      { q: "Che cos'è la CIGO per eventi meteo?", a: "La cassa integrazione guadagni ordinaria (CIGO) copre parte della retribuzione quando il lavoro si ferma per un periodo, per esempio perché pioggia, gelo, vento o caldo bloccano il cantiere. L'impresa presenta domanda all'INPS e allega una relazione tecnica. Questo strumento scrive la relazione." },
      { q: "Da quanta pioggia conta un giorno?", a: "Dipende dal lavoro. Contiamo la pioggia nell'orario di lavoro, dalle 7 alle 17: finiture (intonaci, tinteggiature, pavimenti, impermeabilizzazioni) da 1 mm, movimento terra e lavori stradali da 1,5 mm, opere edili (murature, cemento armato, coperture) da 3 mm. Inoltre gelo a 0 °C o meno entro le 10, vento da 30 nodi e caldo oltre 35 °C, reale o percepito. Fonti: Circolare INPS 139/2016 e Messaggio INPS 1856/2017." },
      { q: "Se indico più giorni ricevo più soldi?", a: "Solo per i giorni in cui il lavoro si è davvero fermato o ridotto. La CIGO paga circa l'80 % della retribuzione per le ore non lavorate, entro un massimale. Un giorno in cui avete lavorato non porta nulla. La relazione è anche una dichiarazione ai sensi del D.P.R. 445/2000: dati falsi sono punibili." },
      { q: "Entro quando va presentata la domanda?", a: "Entro la fine del mese successivo a quello in cui è iniziata la sospensione (D.Lgs. 148/2015 art. 15). Un fermo del 12 novembre va presentato entro il 31 dicembre. Lo strumento mostra la scadenza per i giorni scelti." },
      { q: "Da dove vengono i dati meteo?", a: "Dal modello meteorologico Open-Meteo, ora per ora per il comune scelto. Non è una stazione di misura. L'INPS verifica con i propri bollettini: l'esito è una stima, non un'autorizzazione." },
      { q: "Cosa succede ai miei dati?", a: "Il comune va a Open-Meteo, la frase sul lavoro una sola volta al modello di IA. Non salviamo né l'uno né l'altra. Solo se sblocchi il risultato con la tua email salviamo l'indirizzo per inviarti il risultato. I dettagli sono nell'informativa privacy." },
    ],
  },
  verifactu_check: {
    de: [
      { q: "Was ist VeriFactu?", a: "Spanien will, dass sich keine Rechnung mehr nachträglich löschen oder ändern lässt. Jedes Programm, mit dem Rechnungen geschrieben werden, muss jede Rechnung sicher speichern, mit der vorherigen verketten und einen QR-Code aufdrucken, den der Kunde auf der Seite der Steuerbehörde (AEAT) prüfen kann." },
      { q: "Ab wann gilt die Pflicht?", a: "Laut Amtsblatt (BOE, Real Decreto-ley 15/2025) für Gesellschaften ab dem 1.1.2027 und für Selbstständige ab dem 1.7.2027. Das Finanzministerium hat am 5.10.2026 eine Verschiebung auf Oktober 2028 angekündigt, die aber nicht im BOE steht. Bis dahin gelten die Daten aus dem BOE." },
      { q: "Reichen Word oder Excel?", a: "Das ist der umstrittenste Punkt. Dienen Word oder Excel nur zum Schreiben, Drucken und Ablegen, gelten sie grundsätzlich nicht als Rechnungssystem. Mit Formeln, automatischer Nummerierung oder einem Rechnungsregister können sie eins sein. Am sichersten ist ein Programm, das VeriFactu erfüllt, oder die kostenlose Anwendung der AEAT." },
      { q: "Gilt VeriFactu im Baskenland und in Navarra?", a: "Nein. Im Baskenland gilt TicketBAI der jeweiligen Provinz, in Navarra gelten eigene Regeln. Was du außerhalb dieser Gebiete abrechnest, kann anders sein." },
      { q: "Was passiert mit dem Foto meiner Rechnung?", a: "Es geht einmal an das KI-Modell, das die Pflichtangaben prüft, und wird nicht gespeichert. Deck die Daten deines Kunden vorher mit schwarzen Balken ab." },
    ],
    en: [
      { q: "What is VeriFactu?", a: "Spain wants invoices that can no longer be deleted or changed afterwards. Every program used to write invoices must store each invoice securely, chain it to the previous one and print a QR code the customer can check on the tax agency's (AEAT) website." },
      { q: "When does it apply?", a: "According to the official gazette (BOE, Real Decreto-ley 15/2025), from 1 January 2027 for companies and from 1 July 2027 for the self-employed. The Ministry of Finance announced a postponement to October 2028 on 5 October 2026, but it is not in the BOE. Until it is, the BOE dates apply." },
      { q: "Are Word or Excel enough?", a: "This is the most disputed point. If Word or Excel are only used to write, print and file the invoice, they are in principle not an invoicing system. With formulas, automatic numbering or an invoice register they can be one. The safest choice is a program that meets VeriFactu or the free AEAT app." },
      { q: "Does VeriFactu apply in the Basque Country and Navarre?", a: "No. The Basque Country uses TicketBAI of each province, Navarre has its own rules. What you invoice outside these territories may differ." },
      { q: "What happens to the photo of my invoice?", a: "It goes once to the AI model that checks the required details and is not stored. Cover your customer's details with black bars first." },
    ],
    es: [
      { q: "¿Qué es VeriFactu?", a: "España quiere que ninguna factura se pueda borrar o modificar después. Todo programa con el que se emiten facturas debe guardar cada factura de forma segura, encadenarla con la anterior e imprimir un código QR que el cliente puede comprobar en la web de la AEAT." },
      { q: "¿Desde cuándo es obligatorio?", a: "Según el BOE (Real Decreto-ley 15/2025), desde el 1 de enero de 2027 para sociedades y desde el 1 de julio de 2027 para autónomos. Hacienda anunció el 5 de octubre de 2026 un aplazamiento a octubre de 2028, pero no está publicado en el BOE. Hasta entonces valen las fechas del BOE." },
      { q: "¿Basta con Word o Excel?", a: "Es el punto más discutido. Si Word o Excel solo sirven para escribir, imprimir y archivar la factura, en principio no son un sistema de facturación. Con fórmulas, numeración automática o un registro de facturas pueden serlo. Lo más seguro es un programa que cumpla VeriFactu o la aplicación gratuita de la AEAT." },
      { q: "¿Se aplica en el País Vasco y Navarra?", a: "No. En el País Vasco rige el TicketBAI de cada provincia y en Navarra hay normas propias. Lo que factures fuera de estos territorios puede ser distinto." },
      { q: "¿Qué pasa con la foto de mi factura?", a: "Se envía una sola vez al modelo de IA que revisa los datos obligatorios y no se guarda. Tapa antes los datos de tu cliente con barras negras." },
    ],
  },
  quote_check: {
    de: [
      { q: "Wie bewertet das Werkzeug mein Angebot?", a: "Ein KI-Modell liest das Foto und prüft eine feste Liste: klare Beschreibung der Leistung, Menge und Einzelpreis je Position, was nicht enthalten ist, Gültigkeit, Zahlungsbedingungen, Abschläge, Zeitplan, Preise für Zusatzarbeiten, Firmendaten, ausgewiesene MwSt. und Platz für die Unterschrift. Daraus entstehen eine Note und eine Liste, was du verbessern kannst." },
      { q: "Rechnet das Werkzeug nach?", a: "Ja, und zwar im Code, nicht in der KI: Menge mal Einzelpreis je Position, die Zwischensumme, die MwSt. und den Gesamtbetrag. Abweichungen erscheinen als eigener Befund mit beiden Zahlen." },
      { q: "Ist die Note verbindlich?", a: "Nein. Sie ist eine Einschätzung, keine Rechtsberatung. Für ein allgemeines Handwerksangebot haben wir in Italien und Spanien keine gesetzlich vorgeschriebenen Angaben gefunden, die Liste beschreibt also gute Praxis. Prüf jeden Befund, bevor du ihn übernimmst." },
      { q: "Was passiert mit dem Foto?", a: "Es geht einmal an das KI-Modell zur Auswertung, wird nicht gespeichert und nicht zum Training genutzt. Deck Namen und Adresse deines Kunden vorher mit schwarzen Balken ab." },
    ],
    en: [
      { q: "How does the tool rate my quote?", a: "An AI model reads the photo and checks a fixed list: a clear description of the work, quantity and unit price per position, what is not included, validity, payment terms, deposits, schedule, pricing of extra work, business details, VAT shown separately and space for the customer's signature. The result is a score and a list of what to improve." },
      { q: "Does the tool check the maths?", a: "Yes, in code rather than in the AI: quantity times unit price per position, the subtotal, the VAT and the total. Differences appear as a finding of their own with both figures." },
      { q: "Is the score binding?", a: "No. It is an assessment, not legal advice. For a general trade quote we found no legally required details in Italy or Spain, so the list describes good practice. Check every finding before you use it." },
      { q: "What happens to the photo?", a: "It goes once to the AI model for analysis and is neither stored nor used for training. Cover your customer's name and address with black bars first." },
    ],
    it: [
      { q: "Come valuta il mio preventivo?", a: "Un modello di IA legge la foto e controlla un elenco fisso: descrizione chiara del lavoro, quantità e prezzo unitario per voce, cosa non è incluso, validità, condizioni di pagamento, acconti, tempi, prezzi dei lavori extra, dati dell'impresa, IVA indicata a parte e spazio per la firma del cliente. Ne escono un voto e un elenco di cosa migliorare." },
      { q: "Controlla anche i conti?", a: "Sì, nel codice e non con l'IA: quantità per prezzo unitario per ogni voce, il subtotale, l'IVA e il totale. Le differenze compaiono come osservazione con entrambe le cifre." },
      { q: "Il voto è vincolante?", a: "No. È una valutazione, non una consulenza legale. Per un preventivo artigiano generico non abbiamo trovato dati obbligatori per legge in Italia o in Spagna: l'elenco descrive buone pratiche. Controlla ogni osservazione prima di usarla." },
      { q: "Cosa succede alla foto?", a: "Va una sola volta al modello di IA per l'analisi, non viene salvata né usata per l'addestramento. Copri prima nome e indirizzo del cliente con barre nere." },
    ],
    es: [
      { q: "¿Cómo valora mi presupuesto?", a: "Un modelo de IA lee la foto y revisa una lista fija: descripción clara del trabajo, cantidad y precio unitario por partida, qué no está incluido, validez, condiciones de pago, anticipos, plazos, precio de trabajos extra, datos de la empresa, IVA desglosado y espacio para la firma del cliente. El resultado es una nota y una lista de qué mejorar." },
      { q: "¿Revisa también las cuentas?", a: "Sí, en el código y no con la IA: cantidad por precio unitario en cada partida, el subtotal, el IVA y el total. Las diferencias aparecen como hallazgo propio con ambas cifras." },
      { q: "¿La nota es vinculante?", a: "No. Es una valoración, no asesoramiento legal. Para un presupuesto de obra general no encontramos datos obligatorios por ley en Italia ni en España, así que la lista describe buenas prácticas. Revisa cada hallazgo antes de usarlo." },
      { q: "¿Qué pasa con la foto?", a: "Se envía una sola vez al modelo de IA para analizarla, no se guarda ni se usa para entrenar. Tapa antes el nombre y la dirección de tu cliente con barras negras." },
    ],
  },
  payment_reminder: {
    de: [
      { q: "Welche Zinsen darf ich verlangen?", a: "Gegenüber Betrieben in Italien und Spanien gilt der Referenzzins der EZB plus 8 Prozentpunkte, im zweiten Halbjahr 2026 also 10,40 %, dazu eine Pauschale von 40 € (Italien: D.Lgs. 231/2002, Spanien: Ley 3/2004). Gegenüber Privatleuten gilt der gesetzliche Zins: 2026 in Italien 1,60 %, in Spanien 3,25 %." },
      { q: "Wie deutlich sollte der erste Brief sein?", a: "Du wählst zwischen freundlicher Erinnerung, deutlicher Mahnung und letzter Mahnung vor dem Anwalt. Berechnet werden die Zinsen immer. Die freundliche Erinnerung erwähnt sie nur als Hinweis, ab der deutlichen Mahnung werden Zinsen und, gegenüber Betrieben, die Pauschale gefordert." },
      { q: "Warum ist dieses Experiment beendet?", a: "Der Mahnbrief war eines der ersten beiden Experimente. Die Seite funktioniert weiter. Die Begründung steht in der Abgabe." },
      { q: "Was passiert mit meinen Angaben?", a: "Betrag, Daten und die Zeile zur Arbeit gehen einmal an das KI-Modell und werden nicht gespeichert. Die Zinsen rechnet der Code mit den amtlichen Sätzen. Nur wenn du den Brief mit deiner E-Mail-Adresse freischaltest, speichern wir die Adresse." },
    ],
    en: [
      { q: "What interest can I charge?", a: "Towards businesses in Italy and Spain, the ECB reference rate plus 8 percentage points applies, 10.40 % in the second half of 2026, plus a flat fee of €40 (Italy: D.Lgs. 231/2002, Spain: Ley 3/2004). Towards private customers, the legal rate applies: in 2026, 1.60 % in Italy and 3.25 % in Spain." },
      { q: "How firm should the first letter be?", a: "You choose between a friendly nudge, a clear reminder and a last call before the lawyer. Interest is always calculated. The friendly nudge only mentions it; from the clear reminder on, interest and, towards businesses, the flat fee are claimed." },
      { q: "Why did this experiment end?", a: "The payment reminder was one of the first two experiments. The page still works. The reasons are in the write-up." },
      { q: "What happens to my data?", a: "Amount, dates and the line about the work go once to the AI model and are not stored. The interest is calculated in code with the official rates. Only if you unlock the letter with your email do we keep the address." },
    ],
    it: [
      { q: "Quali interessi posso chiedere?", a: "Verso le imprese in Italia e in Spagna vale il tasso di riferimento BCE più 8 punti percentuali, nel secondo semestre 2026 il 10,40 %, più un indennizzo forfettario di 40 € (Italia: D.Lgs. 231/2002, Spagna: Ley 3/2004). Verso i privati vale l'interesse legale: nel 2026 l'1,60 % in Italia e il 3,25 % in Spagna." },
      { q: "Quanto deve essere deciso il primo sollecito?", a: "Scegli tra promemoria gentile, sollecito chiaro e ultimo avviso prima dell'avvocato. Gli interessi sono sempre calcolati. Il promemoria gentile li cita solo come nota, dal sollecito chiaro in poi vengono chiesti interessi e, verso le imprese, l'indennizzo." },
      { q: "Perché questo esperimento è concluso?", a: "Il sollecito è stato uno dei primi due esperimenti. La pagina funziona ancora. I motivi sono nella relazione finale." },
      { q: "Cosa succede ai miei dati?", a: "Importo, date e la riga sul lavoro vanno una sola volta al modello di IA e non vengono salvati. Gli interessi li calcola il codice con i tassi ufficiali. Solo se sblocchi la lettera con la tua email salviamo l'indirizzo." },
    ],
    es: [
      { q: "¿Qué intereses puedo reclamar?", a: "Frente a empresas en Italia y España se aplica el tipo de referencia del BCE más 8 puntos porcentuales, en el segundo semestre de 2026 el 10,40 %, más una indemnización de 40 € (Italia: D.Lgs. 231/2002, España: Ley 3/2004). Frente a particulares se aplica el interés legal: en 2026 el 1,60 % en Italia y el 3,25 % en España." },
      { q: "¿Qué tono debe tener la primera carta?", a: "Eliges entre recordatorio amable, reclamación clara y último aviso antes del abogado. Los intereses se calculan siempre. El recordatorio amable solo los menciona; desde la reclamación clara se reclaman los intereses y, frente a empresas, la indemnización." },
      { q: "¿Por qué terminó este experimento?", a: "La reclamación de pago fue uno de los dos primeros experimentos. La página sigue funcionando. Los motivos están en la entrega." },
      { q: "¿Qué pasa con mis datos?", a: "Importe, fechas y la línea sobre el trabajo se envían una sola vez al modelo de IA y no se guardan. Los intereses los calcula el código con los tipos oficiales. Solo si desbloqueas la carta con tu email guardamos la dirección." },
    ],
  },
};
