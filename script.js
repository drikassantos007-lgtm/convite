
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
// CONFIRMAÇÃO PELO SUPABASE
// ==========================================

const statusConfirmacao =
    document.querySelector("#statusConfirmacao");

const botaoConfirmar =
    document.querySelector("#confirmarPresenca");

formulario.addEventListener("submit", async event => {

    event.preventDefault();

    const nome = document
        .querySelector("#nome")
        .value
        .trim()
        .replace(/\s+/g, " ");

    if (!nome) return;

    botaoConfirmar.disabled = true;

    botaoConfirmar.textContent = "Confirmando...";

    statusConfirmacao.textContent = "";

    try {

        const { error } = await banco
            .from("confirmacoes")
            .insert({ nome: nome });

        if (error) {

            if (error.code === "23505") {

                statusConfirmacao.textContent =
                    "Já existe uma confirmação com esse nome! ♡";

            } else {

                statusConfirmacao.textContent =
                    "Não foi possível confirmar. Tente novamente.";

                console.error(error);

            }

            botaoConfirmar.disabled = false;

            botaoConfirmar.textContent =
                "Confirmar presença ♥";

            return;

        }

        statusConfirmacao.textContent =
            `Obrigada, ${nome}! Sua presença está confirmada. ♡`;

        botaoConfirmar.textContent =
            "✓ Presença confirmada";

        document.querySelector("#nome").disabled = true;

        soltarConfetes();

    } catch (erro) {

        console.error(erro);

        statusConfirmacao.textContent =
            "Erro de conexão. Tente novamente.";

        botaoConfirmar.disabled = false;

        botaoConfirmar.textContent =
            "Confirmar presença ♥";

    }

});
