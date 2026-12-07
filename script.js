
// ==========================================
// ELEMENTOS PRINCIPAIS
// ==========================================

const cover = document.querySelector("#capa");
const invite = document.querySelector("#convite");
const refusal = document.querySelector("#recusa");

const abrir = document.querySelector("#abrir");
const abrirTexto = document.querySelector("#abrirTexto");
const nao = document.querySelector("#nao");
const segundaChance = document.querySelector("#segundaChance");

const music = document.querySelector("#music");
const audio = document.querySelector("#musicaFundo");

const formulario = document.querySelector("#rsvp");

// Volume da música: 50%
audio.volume = 0.50;


// ==========================================
// CONFETES VERMELHO BORDÔ
// ==========================================

function soltarConfetes() {

    if (typeof confetti !== "function") {
        console.warn("Biblioteca de confetes indisponível.");
        return;
    }

    const cores = [
        "#650c12",
        "#800020",
        "#800000",
        "#a5202c",
        "#b22222",
        "#9b2335",
        "#4a0404"
    ];

    const duracao = 2000;
    const final = Date.now() + duracao;

    // Explosão inicial no centro

    confetti({
        particleCount: 100,
        spread: 100,
        startVelocity: 45,
        origin: { x: 0.5, y: 0.6 },
        colors: cores,
        zIndex: 9999,
        disableForReducedMotion: true
    });

    // Confetes nas laterais

    function animar() {

 if (invite.hidden) return;

        confetti({
            particleCount: 3,
            angle: 60,
            spread: 65,
            startVelocity: 45,
            origin: { x: 0, y: 0.65 },
            colors: cores,
            zIndex: 9999,
            disableForReducedMotion: true
        });

        confetti({
            particleCount: 3,
            angle: 120,
            spread: 65,
            startVelocity: 45,
            origin: { x: 1, y: 0.65 },
            colors: cores,
            zIndex: 9999,
            disableForReducedMotion: true
        });

        if (Date.now() < final) {
            requestAnimationFrame(animar);
        }

    }

    animar();

}

// ==========================================
// NAVEGAÇÃO ENTRE TELAS
// ==========================================

let telaAtual = cover;
const historico = [];

function mostrarTela(tela, registrar = true) {

    if (tela === telaAtual) return;

    if (registrar) {
        historico.push(telaAtual);
    }

    const telas = [cover, invite, refusal];

    telas.forEach(item => {
        item.hidden = true;
        item.classList.remove("reveal");
    });

    tela.hidden = false;
    tela.classList.add("reveal");

    telaAtual = tela;

    window.scrollTo(0, 0);
}


// ==========================================
// VOLTAR PARA A TELA ANTERIOR
// ==========================================

function voltarTela() {

    if (historico.length === 0) return;

    const telaAnterior = historico.pop();

    mostrarTela(telaAnterior, false);

    // Interromper os confetes ao voltar

    if (typeof confetti === "function") {
        confetti.reset();
    }
}


// ==========================================
// EVENTOS DOS BOTÕES VOLTAR
// ==========================================

document.querySelectorAll(".btn-voltar")
    .forEach(botao => {

        botao.addEventListener("click", voltarTela);

    });



// ==========================================
// ABRIR A CARTA
// ==========================================

function openInvite() {

    if (!invite.hidden) return;

    mostrarTela(invite);

    // Soltar confetes

    soltarConfetes();

    // Iniciar música

    audio.play().catch(erro => {

        console.warn("Não foi possível tocar a música:", erro);

        atualizarBotaoMusica();

    });

}

abrir.addEventListener("click", openInvite);

abrirTexto.addEventListener("click", openInvite);


// ==========================================
// BOTÃO NÃO
// ==========================================

nao.addEventListener("click", () => {

    mostrarTela(refusal);

});


// ==========================================
// SEGUNDA CHANCE
// ==========================================

segundaChance.addEventListener("click", () => {

    openInvite();

});


// ==========================================
// CONTROLE DA MÚSICA
// ==========================================

function atualizarBotaoMusica() {

    const tocando = !audio.paused;

    music.textContent = tocando
        ? "♫ Música: ligada"
        : "♫ Música: desligada";

    music.setAttribute(
        "aria-pressed",
        String(tocando)
    );

}

music.addEventListener("click", async () => {

    if (audio.paused) {

        try {

            await audio.play();

        } catch (erro) {

            console.error("Erro ao reproduzir música:", erro);

            music.textContent = "Música indisponível";

        }

    } else {

        audio.pause();

    }

});

audio.addEventListener("play", atualizarBotaoMusica);

audio.addEventListener("pause", atualizarBotaoMusica);

audio.addEventListener("error", () => {

    console.error("Verifique o arquivo assets/musica.mp3");

    music.textContent = "Música indisponível";

});




// ==========================================
// CONFIRMAÇÃO DE PRESENÇA
// SUPABASE + WHATSAPP
// ==========================================

const statusConfirmacao =
    document.querySelector("#statusConfirmacao");

const botaoConfirmar =
    document.querySelector("#confirmarPresenca");

const botaoWhats =
    document.querySelector("#confirmarWhats");

const campoNome =
    document.querySelector("#nome");

let enviando = false;


// ==========================================
// SALVAR NO BANCO DE DADOS
// ==========================================

async function salvarPresenca(nome) {

    const { error } = await banco
        .from("confirmacoes")
        .insert({ nome: nome });

    if (error) {

        // Nome já registrado

        if (error.code === "23505") {
            return "duplicado";
        }

        throw error;

    }

    return "confirmado";

}


// ==========================================
// PROCESSAR CONFIRMAÇÃO
// ==========================================

async function confirmarPresenca(peloWhatsApp = false) {

    if (enviando) return;

    const nome = campoNome.value
        .trim()
        .replace(/\s+/g, " ");

    if (!nome) {

        statusConfirmacao.textContent =
            "Por favor, informe seu nome. ♡";

        campoNome.focus();

        return;

    }

    enviando = true;

    botaoConfirmar.disabled = true;
    botaoWhats.disabled = true;

    statusConfirmacao.textContent =
        "Registrando sua presença...";

    try {

        const resultado = await salvarPresenca(nome);

        if (resultado === "duplicado") {

            statusConfirmacao.textContent =
                "Já existe uma confirmação com esse nome! ♡";

        } else {

            statusConfirmacao.textContent =
                `Obrigada, ${nome}! Sua presença está confirmada. ♡`;

            soltarConfetes();

        }

        botaoConfirmar.textContent =
            "✓ Presença registrada";

    } catch (erro) {

        console.error(erro);

        statusConfirmacao.textContent =
            "Não foi possível registrar sua presença automaticamente.";

        // WhatsApp continua disponível caso o banco falhe

        if (!peloWhatsApp) return;

    } finally {

        enviando = false;

        botaoConfirmar.disabled = false;
        botaoWhats.disabled = false;

    }

    // Abrir WhatsApp, se essa opção foi escolhida

    if (peloWhatsApp) {

        abrirWhatsApp(nome);

    }

}


// ==========================================
// CONFIRMAÇÃO AUTOMÁTICA
// ==========================================

formulario.addEventListener("submit", event => {

    event.preventDefault();

    confirmarPresenca(false);

});


// ==========================================
// CONFIRMAÇÃO PELO WHATSAPP
// ==========================================

botaoWhats.addEventListener("click", () => {

    confirmarPresenca(true);

});


// ==========================================
// ABRIR WHATSAPP
// ==========================================

function abrirWhatsApp(nome) {

    const telefone = "5541984725913";

    const mensagem =
        `Oi! Aqui é ${nome}. ♡\n\n` +
        `Confirmo minha presença na comemoração ` +
        `dos seus 24 anos!\n\n` +
        `Data: 14/12 às 20h\n` +
        `Local: Espeto Mania\n\n` +
        `Até lá! ♥`;

    const url =
        `https://wa.me/${telefone}?text=` +
        encodeURIComponent(mensagem);

    window.location.href = url;

}


    }

});
