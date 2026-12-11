import { doc, getDocFromServer, runTransaction, serverTimestamp } from "../vendor/firebase-12.11.0/firebase-firestore.js";

export function periodoFolioPersonal(date = new Date()){
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone:"America/Mexico_City", year:"numeric", month:"numeric", day:"numeric"
  }).formatToParts(date).map(({type,value}) => [type,value]));
  const jueves = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day));
  jueves.setUTCDate(jueves.getUTCDate() + 4 - (jueves.getUTCDay() || 7));
  const anio = jueves.getUTCFullYear();
  const semana = Math.ceil((1 + (jueves - Date.UTC(anio, 0, 1)) / 86400000) / 7);
  return `${anio}-${String(semana).padStart(2,"0")}`;
}

export async function emitirValePersonal(db, vale){
  const serie = `${vale.esPermisoImss === true ? "IMSS" : "VP"}-${periodoFolioPersonal()}`;
  const ref = doc(db,"vales_personal",vale.id);
  const contador = doc(db,"vales_personal_consecutivos",serie);
  for(let intento = 0; ; intento++){
    let numero;
    try{
      return await runTransaction(db, async tx => {
        const existente = await tx.get(ref);
        if(existente.exists()){
          const data = existente.data();
          if(data.createdByUid !== vale.createdByUid) throw new Error("El identificador ya está en uso.");
          return data;
        }
        const previo = await tx.get(contador);
        numero = (previo.exists() ? previo.data().numero : 0) + 1;
        if(!Number.isInteger(numero) || numero > 9999) throw new Error("Se agotó el consecutivo de esta semana.");
        const folio = `${serie}-${String(numero).padStart(4,"0")}`;
        const emitido = {...vale, folio, folioSerie:serie, folioNumero:numero};
        tx.set(contador,{numero, ultimoValeId:vale.id});
        tx.set(ref,{...emitido, createdAt:serverTimestamp(), updatedAt:serverTimestamp()});
        return emitido;
      });
    }catch(error){
      if(error.code !== "permission-denied" || !numero || intento >= 4) throw error;
      // El emulador puede evaluar la regla contra un contador que ya avanzó.
      const actual = await getDocFromServer(contador).catch(() => null);
      if((actual?.data()?.numero || 0) < numero) throw error;
    }
  }
}
