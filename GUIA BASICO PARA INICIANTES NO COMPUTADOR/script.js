const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
        const isOpen = siteNav.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    });

    siteNav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            siteNav.classList.remove('is-open');
            menuToggle.setAttribute('aria-expanded', 'false');
            menuToggle.setAttribute('aria-label', 'Abrir menu');
        });
    });
}

document.querySelectorAll('[data-print]').forEach((button) => {
    button.addEventListener('click', () => window.print());
});

const searchForm = document.querySelector('#site-search');
const searchInput = document.querySelector('#site-search-input');
const searchResults = document.querySelector('#search-results');

function normalizeText(value) {
    return value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

if (searchForm && searchInput && searchResults) {
    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const query = normalizeText(searchInput.value.trim());
        searchResults.replaceChildren();

        if (!query) {
            searchResults.textContent = 'Digite um assunto para buscar no guia.';
            searchInput.focus();
            return;
        }

        const terms = query.split(/\s+/).filter(Boolean);
        const entries = Array.from(document.querySelectorAll('[data-search-entry]'));
        const matches = entries.filter((entry) => {
            const text = normalizeText([
                entry.dataset.searchTitle || '',
                entry.dataset.searchTerms || '',
                entry.textContent || ''
            ].join(' '));
            return terms.every((term) => text.includes(term));
        }).slice(0, 6);

        if (matches.length === 0) {
            searchResults.textContent = 'Não encontrei esse assunto. Tente buscar por “mouse”, “internet”, “e-mail” ou “cursos”.';
            return;
        }

        const heading = document.createElement('p');
        heading.className = 'search-result-count';
        heading.textContent = matches.length === 1 ? '1 resultado encontrado:' : `${matches.length} resultados encontrados:`;
        const list = document.createElement('div');
        list.className = 'search-result-list';

        matches.forEach((entry) => {
            const link = document.createElement('a');
            const target = entry.matches('a') ? entry : entry.querySelector('a');
            link.href = target ? target.href : '#aprenda';
            link.textContent = entry.dataset.searchTitle || entry.querySelector('h3, strong')?.textContent || 'Abrir conteúdo';
            if (target && target.target === '_blank') {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
            }
            list.append(link);
        });

        searchResults.append(heading, list);
    });
}

const assistantPanel = document.querySelector('#assistant-panel');
const assistantLauncher = document.querySelector('.assistant-launcher');
const assistantClose = document.querySelector('.assistant-close');
const assistantForm = document.querySelector('#assistant-form');
const assistantInput = document.querySelector('#assistant-input');
const assistantMessages = document.querySelector('#assistant-messages');

const assistantAnswers = [
    {
        terms: ['copiar', 'colar'],
        answer: 'Para copiar: selecione o texto ou arquivo e pressione Ctrl + C. Depois, clique onde quer colocar e pressione Ctrl + V. Para recortar e mover, use Ctrl + X e depois Ctrl + V.'
    },
    {
        terms: ['salvar', 'arquivo', 'documento'],
        answer: 'No programa, abra o menu Arquivo e escolha Salvar como. Selecione Documentos, dê um nome fácil de lembrar e clique em Salvar. Se já salvou antes, Ctrl + S atualiza o arquivo.'
    },
    {
        terms: ['mouse', 'clicar', 'clique'],
        answer: 'Mova o mouse para levar a seta até o item. Um clique seleciona; dois cliques rápidos abrem; o botão direito mostra opções. No notebook, o touchpad funciona como mouse.'
    },
    {
        terms: ['teclado', 'digitar', 'escrever'],
        answer: 'Clique primeiro no espaço onde quer escrever. Use as letras do teclado; Enter inicia uma nova linha, Backspace apaga e a barra de espaço separa palavras. Experimente no Bloco de Notas.'
    },
    {
        terms: ['internet', 'pesquisa', 'pesquisar', 'navegador', 'site'],
        answer: 'Abra um navegador, como Edge ou Chrome. Clique na barra de endereço no alto, digite o que procura e pressione Enter. Antes de informar senhas ou dados, confira se o site é confiável.'
    },
    {
        terms: ['email', 'e-mail', 'mensagem', 'correio'],
        answer: 'Abra o serviço de e-mail e escolha Nova mensagem. Preencha o endereço do destinatário, o assunto e o texto; confira o endereço antes de clicar em Enviar. Nunca compartilhe sua senha ou códigos.'
    },
    {
        terms: ['pasta', 'organizar', 'documentos'],
        answer: 'Abra o Explorador de Arquivos pelo ícone de pasta. Entre em Documentos para encontrar seus textos. Para criar uma pasta, clique com o botão direito em um espaço vazio e escolha Novo > Pasta.'
    },
    {
        terms: ['desligar', 'ligar', 'iniciar'],
        answer: 'Para ligar, pressione uma vez o botão de energia e aguarde. Para desligar o Windows com segurança, abra Iniciar, escolha o ícone de energia e clique em Desligar. Salve seu trabalho primeiro.'
    }
];

function addAssistantMessage(text, kind) {
    const bubble = document.createElement('p');
    bubble.className = `assistant-bubble ${kind}`;
    bubble.textContent = text;
    assistantMessages.append(bubble);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;
}

function answerAssistant(question) {
    const normalizedQuestion = normalizeText(question);
    const match = assistantAnswers.find((item) =>
        item.terms.some((term) => normalizedQuestion.includes(normalizeText(term)))
    );
    addAssistantMessage(question, 'assistant-question');
    addAssistantMessage(match
        ? match.answer
        : 'Ainda não tenho uma resposta pronta para esse assunto. Tente perguntar sobre mouse, teclado, internet, e-mail, pastas, arquivos ou como salvar. Você também pode usar a busca do site.', 'assistant-reply');
}

if (assistantPanel && assistantLauncher && assistantMessages) {
    const setAssistantOpen = (isOpen) => {
        assistantPanel.hidden = !isOpen;
        assistantLauncher.setAttribute('aria-expanded', String(isOpen));
        if (isOpen && assistantInput) assistantInput.focus();
    };

    assistantLauncher.addEventListener('click', () => {
        setAssistantOpen(assistantPanel.hidden);
    });

    assistantClose?.addEventListener('click', () => setAssistantOpen(false));

    assistantForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        const question = assistantInput.value.trim();
        if (!question) return;
        answerAssistant(question);
        assistantInput.value = '';
        assistantInput.focus();
    });

    document.querySelectorAll('[data-assistant-question]').forEach((button) => {
        button.addEventListener('click', () => {
            answerAssistant(button.dataset.assistantQuestion);
        });
    });
}

const ebookPages = Array.from(document.querySelectorAll('.ebook-print-page'));

ebookPages.forEach((page, index) => {
    const footer = document.createElement('nav');
    footer.className = 'ebook-page-footer';
    footer.setAttribute('aria-label', `Navegação da página ${index + 1}`);

    if (index > 0) {
        const previous = document.createElement('a');
        previous.href = `#${ebookPages[index - 1].id}`;
        previous.textContent = '← Página anterior';
        footer.append(previous);
    }

    const pageNumber = document.createElement('span');
    pageNumber.className = 'ebook-page-number';
    pageNumber.textContent = `Página ${index + 1} de ${ebookPages.length}`;
    footer.append(pageNumber);

    if (index < ebookPages.length - 1) {
        const next = document.createElement('a');
        next.href = `#${ebookPages[index + 1].id}`;
        next.textContent = index === 0 ? 'Sumário e próxima página →' : 'Próxima página →';
        footer.append(next);
    }

    page.append(footer);
});
