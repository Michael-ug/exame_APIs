const urlApi = "https://mindicador.cl/api";
const indicadores = {
    USD: "dolar",
    EUR: "euro",
    CLP: null,
};

const resultadoTexto = document.getElementById("resultado");

function mostrarResultado(mensaje) {
    resultadoTexto.innerText = mensaje;
}

function validarEntrada(cantidad, hacia) {
    if (isNaN(cantidad) || cantidad <= 0) {
        mostrarResultado("Introduce una cantidad válida.");
        return false;
    }

    if (!hacia) {
        mostrarResultado("Selecciona la moneda de destino.");
        return false;
    }

    return true;
}

async function obtenerValorEnCLP(codigo) {
    if (codigo === "CLP") {
        return 1;
    }

    const indicador = indicadores[codigo];
    if (!indicador) {
        throw new Error(`La moneda ${codigo} no está soportada.`);
    }

    const respuesta = await fetch(`${urlApi}/${indicador}`);
    if (!respuesta.ok) {
        throw new Error(`Error al consultar ${indicador}: ${respuesta.status}`);
    }

    const data = await respuesta.json();
    const valor = data?.serie?.[0]?.valor;

    if (typeof valor !== "number") {
        throw new Error(`No se encontró un valor válido para ${codigo}.`);
    }

    return valor;
}

async function convertir() {
    const cantidad = parseFloat(document.getElementById("cantidad").value);
    const hacia = document.getElementById("hacia").value;
    const desde = "CLP";

    if (!validarEntrada(cantidad, hacia)) {
        return;
    }

    if (desde === hacia) {
        mostrarResultado(`${cantidad.toFixed(2)} ${desde} = ${cantidad.toFixed(2)} ${hacia}`);
        return;
    }

    mostrarResultado("Convirtiendo...");

    try {
        const [valorDesde, valorHacia] = await Promise.all([
            obtenerValorEnCLP(desde),
            obtenerValorEnCLP(hacia),
        ]);

        const tasa = valorDesde / valorHacia;
        const convertido = cantidad * tasa;

        mostrarResultado(
            `${cantidad.toFixed(2)} ${desde} = ${convertido.toFixed(2)} ${hacia} (tasa: ${tasa.toFixed(4)})`
        );
    } catch (error) {
        console.error("Error al convertir monedas:", error);
        mostrarResultado("Error obteniendo tasas. Inténtalo más tarde.");
    }
}

let graficoActual = null;

async function getGrafico(moneda){
    try {
        const indicador = moneda === "USD" ? "dolar" : "euro";
        const res = await fetch(`https://mindicador.cl/api/${indicador}`);
        const data = await res.json();
        return data.serie.slice(0, 10).reverse();
    } catch (error) {
        console.error("Error al obtener datos:", error);
        return [];
    }
}

function prepararGrafico(datos, nombreMoneda){
    const fechas = datos.map((item) => {
        const fecha = new Date(item.fecha);
        return fecha.toLocaleDateString("es-CL");
    });
    
    const valores = datos.map((item) => Number(item.valor));
    
    const config = {
        type: "line",
        data: {
            labels: fechas,
            datasets: [{
                label: `Valor del ${nombreMoneda} (CLP)`,
                borderColor: "green",
                backgroundColor: "rgba(0, 128, 0, 0.1)",
                data: valores
            }]
        }
    };
    
    return config;
}

async function renderGrafico(moneda) {
    const canvas = document.getElementById("grafico");
    
    if (!canvas) {
        console.log("No se encontró el canvas");
        return;
    }
    if (graficoActual) {
        graficoActual.destroy();
    }
    
    const datos = await getGrafico(moneda);
    
    const nombreMoneda = moneda === "USD" ? "Dólar" : "Euro";
    
    const config = prepararGrafico(datos, nombreMoneda);
    graficoActual = new Chart(canvas, config);
}

function actualizarGrafico() {
    const monedaSelect = document.getElementById("hacia");
    const monedaSeleccionada = monedaSelect.value;
    renderGrafico(monedaSeleccionada);
}

const monedaSelect = document.getElementById("hacia");
if (monedaSelect) {
    monedaSelect.addEventListener("change", actualizarGrafico);
}

const monedaInicial = document.getElementById("hacia")?.value || "USD";
renderGrafico(monedaInicial);