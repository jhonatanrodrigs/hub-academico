// ---------- entrar, criar conta e sair ----------

// (este arquivo vem antes do app.js, por isso não usa o "$" de lá)
const achar = (seletor) => document.querySelector(seletor);
let criandoConta = false;

// O app.js chama esta função quando a API responde "sem login" (401)
function mostrarLogin() {
  if (document.body.className === 'deslogado') return;
  document.body.className = 'deslogado';
  document.querySelectorAll('dialog[open]').forEach((modal) => modal.close());
  modoDoLogin(false);
}

// Campo escondido fica desligado: não é exigido nem enviado
function mostrarCampo(nome, visivel) {
  const campo = achar('#form-entrar').elements[nome];
  campo.disabled = !visivel;
  campo.closest('label').hidden = !visivel;
}

// A mesma caixa serve para entrar e para criar a conta
function modoDoLogin(criar) {
  criandoConta = criar;
  achar('#form-entrar').reset();
  mostrarCampo('confirmacao', criar);
  mostrarCampo('curso', criar);
  achar('#entrar h2').textContent = criar ? 'Criar conta' : 'Entrar';
  achar('#botao-entrar').textContent = criar ? 'Criar conta' : 'Entrar';
  achar('#trocar-modo').textContent = criar ? 'Já tenho conta' : 'Criar uma conta';
  achar('#dica-entrar').hidden = criar;
  achar('#entrar .erro').textContent = '';
}

achar('#trocar-modo').onclick = () => modoDoLogin(!criandoConta);

achar('#form-entrar').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const form = evento.target;
  travando(achar('#botao-entrar'), async () => {
    try {
      const dados = Object.fromEntries(new FormData(form));
      await api(criandoConta ? 'conta/criar' : 'conta/entrar', 'POST', dados);
      location.reload(); // recomeça a tela já com o login feito
    } catch (falha) {
      // conta antiga, ainda sem senha: pede para repetir
      if (falha.message.startsWith('Primeiro acesso')) {
        mostrarCampo('confirmacao', true);
        form.elements.confirmacao.focus();
      }
      achar('#entrar .erro').textContent = falha.message;
    }
  });
});

achar('#sair').onclick = () => executar(async () => {
  await api('conta/sair', 'POST');
  location.reload();
});