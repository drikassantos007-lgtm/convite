
const ADMIN_UID = "79218388-7d6a-4274-ac65-d3d9df810b78";

const login = document.querySelector("#login");
const painel = document.querySelector("#painel");

const loginForm = document.querySelector("#loginForm");
const loginStatus = document.querySelector("#loginStatus");
const painelStatus = document.querySelector("#painelStatus");

const tabela = document.querySelector("#convidados");
const pesquisa = document.querySelector("#pesquisa");

let convidados = [];

let intervalo = null;


// ==========================================
// LOGIN
// ==========================================

loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#senha").value;

    const botao = loginForm.querySelector("button");

    botao.disabled = true;

    loginStatus.textContent = "Entrando...";

    try {

        const { data, error } =
            await banco.auth.signInWithPassword({
                email,
                password
            });

        if (error) {

            loginStatus.textContent =
                "E-mail ou senha incorretos.";

            return;

        }

        if (data.user.id !== ADMIN_UID) {

            await banco.auth.signOut();

            loginStatus.textContent =
                "Acesso não autorizado.";

            return;

        }

        loginForm.reset();

        await abrirPainel();

    } catch (erro) {

        console.error(erro);

        loginStatus.textContent =
            "Erro de conexão. Tente novamente.";

    } finally {

        botao.disabled = false;

    }

});


// ==========================================
// ABRIR PAINEL
// ==========================================

async function abrirPainel() {

    login.hidden = true;

    painel.hidden = false;

    loginStatus.textContent = "";

    await carregarConvidados();

    clearInterval(intervalo);

    // Atualização automática a cada 15 segundos

    intervalo = setInterval(
        carregarConvidados,
        15000
    );

}


// ==========================================
// VERIFICAR SESSÃO
// ==========================================

async function verificarSessao() {

    const { data, error } =
        await banco.auth.getUser();

    if (!error && data.user?.id === ADMIN_UID) {

        await abrirPainel();

    } else {

        login.hidden = false;

        painel.hidden = true;

    }

}

verificarSessao();


// ==========================================
// CARREGAR CONVIDADOS
// ==========================================

async function carregarConvidados() {

    try {

        let registros = [];

        const tamanhoPagina = 500;

        let inicio = 0;

        while (true) {

            const { data, error } = await banco
                .from("confirmacoes")
                .select("id, nome, criado_em")
                .order("criado_em", { ascending: false })
                .order("id", { ascending: false })
                .range(inicio, inicio + tamanhoPagina - 1);

            if (error) throw error;

            registros.push(...data);

            if (data.length < tamanhoPagina) break;

            inicio += tamanhoPagina;

        }

        if (painel.hidden) return;

        convidados = registros;

        atualizarContadores();

        renderizarLista();

        painelStatus.textContent =
            "Última atualização: " +
            new Date().toLocaleTimeString("pt-BR");

    } catch (erro) {

        console.error(erro);

        painelStatus.textContent =
            "Não foi possível atualizar os convidados.";

    }

}


// ==========================================
// CONTADORES
// ==========================================

function dataBrasilia(data) {

    return new Date(data).toLocaleDateString(
        "pt-BR",
        { timeZone: "America/Sao_Paulo" }
    );

}

function atualizarContadores() {

    document.querySelector("#total").textContent =
        convidados.length;

    const hoje = dataBrasilia(new Date());

    const confirmadosHoje = convidados.filter(
        pessoa => dataBrasilia(pessoa.criado_em) === hoje
    );

    document.querySelector("#hoje").textContent =
        confirmadosHoje.length;

}


// ==========================================
// LISTA E PESQUISA
// ==========================================

function renderizarLista() {

    const termo = pesquisa.value
        .trim()
        .toLocaleLowerCase("pt-BR");

    const filtrados = convidados.filter(pessoa =>
        pessoa.nome.toLocaleLowerCase("pt-BR")
            .includes(termo)
    );

    tabela.replaceChildren();

    if (filtrados.length === 0) {

        const linha = tabela.insertRow();

        const celula = linha.insertCell();

        celula.colSpan = 4;

        celula.textContent =
            "Nenhum convidado encontrado.";

        return;

    }

    filtrados.forEach(pessoa => {

        const linha = tabela.insertRow();

        linha.insertCell().textContent = pessoa.nome;

        linha.insertCell().textContent =
            new Date(pessoa.criado_em).toLocaleString(
                "pt-BR",
                { timeZone: "America/Sao_Paulo" }
            );

        const status = linha.insertCell();

        status.className = "status";

        status.textContent = "✓ Confirmado";

        const acao = linha.insertCell();

        const botao = document.createElement("button");

        botao.className = "excluir";

        botao.textContent = "Excluir";

        botao.addEventListener("click", () =>
            excluirConvidado(pessoa.id, pessoa.nome)
        );

        acao.appendChild(botao);

    });

}

pesquisa.addEventListener("input", renderizarLista);


// ==========================================
// EXCLUIR CONVIDADO
// ==========================================

async function excluirConvidado(id, nome) {

    const resposta = confirm(
        `Deseja excluir a confirmação de ${nome}?`
    );

    if (!resposta) return;

    const { error } = await banco
        .from("confirmacoes")
        .delete()
        .eq("id", id);

    if (error) {

        alert("Não foi possível excluir o convidado.");

        console.error(error);

        return;

    }

    await carregarConvidados();

}


// ==========================================
// EXPORTAR CSV PARA EXCEL
// ==========================================

function campoCSV(valor) {

    let texto = String(valor ?? "");

    // Evita interpretação de fórmulas pelo Excel

    if (/^[\s]*[=+\-@]/.test(texto)) {
        texto = "'" + texto;
    }

    return '"' + texto.replace(/"/g, '""') + '"';

}

document.querySelector("#exportar")
    .addEventListener("click", () => {

        const linhas = [
            ["Nome", "Data da confirmação", "Status"]
        ];

        convidados.forEach(pessoa => {

            linhas.push([
                pessoa.nome,

                new Date(pessoa.criado_em)
                    .toLocaleString("pt-BR", {
                        timeZone: "America/Sao_Paulo"
                    }),

                "Confirmado"
            ]);

        });

        const csv = "\uFEFF" + linhas
            .map(linha => linha.map(campoCSV).join(";"))
            .join("\r\n");

        const arquivo = new Blob(
            [csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(arquivo);

        const link = document.createElement("a");

        link.href = url;

        link.download = "convidados-aniversario.csv";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    });


// ==========================================
// ATUALIZAR MANUALMENTE
// ==========================================

document.querySelector("#atualizar")
    .addEventListener("click", carregarConvidados);


// ==========================================
// SAIR
// ==========================================

document.querySelector("#sair")
    .addEventListener("click", async () => {

        clearInterval(intervalo);

        painel.hidden = true;

        convidados = [];

        tabela.replaceChildren();

        document.querySelector("#total").textContent = "—";

        document.querySelector("#hoje").textContent = "—";

        pesquisa.value = "";

        const { error } = await banco.auth.signOut();

        login.hidden = false;

        loginStatus.textContent = error
            ? "Não foi possível encerrar a sessão. Tente novamente."
            : "";

    });
