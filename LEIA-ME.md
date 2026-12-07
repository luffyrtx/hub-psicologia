# HUB psicologia

Sistema web (PWA) para psicóloga autônoma: pacientes, agenda, sessões, pagamentos, relatórios e prontuário protegido.
Tudo em HTML/CSS/JS puro, sem instalar nada. Hospedagem na Vercel, banco no Supabase, código no GitHub.

## Dois jeitos de usar
- **Demonstração** (padrão): não precisa de conta nenhuma. Os dados ficam só no seu navegador. Serve para conhecer o sistema.
- **Online** (com Supabase): login, cadastro, secretária, dados na nuvem e isolamento entre consultórios.

## 1) Testar agora (demonstração)
1. Abra a pasta e rode `python3 -m http.server 8000` (ou use a extensão Live Server do VS Code).
2. Acesse http://localhost:8000, crie o espaço e use o botão "Carregar exemplos" em Ajustes.

## 2) Ligar ao Supabase (online) — passo a passo
1. Crie uma conta grátis em supabase.com e um projeto novo (escolha a região South America (São Paulo) e anote a senha do banco).
2. No menu **SQL Editor** → **New query**: abra o arquivo `banco/criar-banco.sql`, copie tudo, cole e clique **Run**.
   - Esse arquivo pode ser rodado de novo sempre que sair uma versão nova: ele só cria o que falta e renova as regras de segurança.
3. Cole `banco/verificar-banco.sql` numa nova query e rode. Todas as linhas devem dizer **ok**. Se aparecer ERRO, não use o sistema ainda e me avise.
4. Em **Authentication → Sign In / Providers → Email**: deixe **Confirm email LIGADO** (é isso que impede que alguém use o e-mail de outra pessoa para entrar como secretária) e coloque **Minimum password length = 8**.
5. Em **Authentication → URL Configuration**: em *Site URL* coloque o endereço do seu site na Vercel (ex.: https://meu-hub.vercel.app) e adicione o mesmo endereço em *Redirect URLs*. É para onde voltam os links de confirmar e-mail e recuperar senha.
6. Em **Project Settings → API** copie a **Project URL** e a chave **anon / publishable**. Abra `scripts/configuracao.js` e preencha:
   `window.HUB_SUPABASE = { url: 'https://xxxx.supabase.co', chave: 'sb_publishable_...' };`
   Essa chave pode ficar no site: quem protege os dados são as regras do banco. **Nunca** coloque aqui a chave "service_role".
7. Suba a pasta no GitHub. Na Vercel: **Add New → Project** → escolha o repositório → Framework **Other**, sem comando de build → Deploy.
8. Abra o site e clique em **Criar conta**. A primeira conta de cada pessoa cria um consultório novo e isolado.

## 3) Lembretes no celular (opcional)
O HUB avisa antes de cada sessão, mesmo com o app fechado. O texto do aviso mostra só o horário ("Você tem uma sessão às 14:00"), nunca o nome do paciente.
1. No computador, dentro da pasta do projeto, rode `node gerar-chaves-push.js`. Ele mostra duas chaves (pública e privada).
2. Copie a chave **pública** para `scripts/configuracao.js`, em `window.HUB_PUSH_PUBLICA = '...'`.
3. Na Vercel: **Settings → Environment Variables** e crie estas variáveis (a chave "service_role" é secreta: ela só pode ficar aqui, nunca no código):
   - `SUPABASE_URL` (a mesma URL do projeto)
   - `SUPABASE_SERVICE_KEY` (Supabase → Project Settings → API → service_role)
   - `VAPID_PUBLIC` e `VAPID_PRIVATE` (as duas chaves do passo 1)
   - `VAPID_SUBJECT` (algo como `mailto:seu@email.com`)
   - `CRON_SECRET` (uma senha longa inventada por você)
4. Faça um novo deploy. Depois crie uma tarefa grátis em cron-job.org (ou outro agendador) que chame **a cada 5 minutos** `https://SEU-SITE/api/push?a=cron` com o cabeçalho `Authorization: Bearer SEU_CRON_SECRET`.
5. No celular, instale o app e vá em **Ajustes → Lembretes no celular → Ativar neste aparelho**. Use "Enviar teste" para conferir. No iPhone o app precisa estar instalado na Tela de Início.

## Secretária
Em **Ajustes → Equipe**, a psicóloga convida o e-mail da secretária. A secretária abre o site, clica em **Criar conta** com esse mesmo e-mail e já entra no consultório. Ela vê agenda, pacientes e financeiro. Ela não vê o prontuário (isso é garantido no banco, não só na tela) e não consegue excluir paciente nem sessão que tenha plano.

## O que cada tela tem
Hoje (com confirmação das sessões e lembrete por WhatsApp), Agenda (dia, semana, mês, remarcar em um toque), Pacientes (cadastro, documentos, termo de consentimento, exportar dados, excluir), Financeiro (com baixa de vários pagamentos de uma vez), Prontuário (PIN, pauta, atividades, anotações, anexos, histórico), Relatórios (PDF e Excel) e Ajustes (cor, foto, logo, conta, 2FA opcional, equipe, lembretes no celular, registro de atividades, política de privacidade, cópia de segurança, excluir conta). Ajuda: botão ? no canto, passeio guiado, perguntas frequentes e atalhos de teclado (N, H, A, P, F, O, R, J, / e ?).

## Segurança e privacidade (o que existe de verdade)
- Cada psicóloga é um consultório isolado: regras de linha (RLS) em todas as tabelas e chaves compostas que impedem ligar dados de um consultório a outro.
- Prontuário e anexos clínicos só para a psicóloga; histórico de acessos que ninguém consegue editar nem apagar; auditoria sem conteúdo clínico.
- Senha mínima de 8, bloqueio depois de 5 erros, saída automática por inatividade, 2FA opcional (aplicativo autenticador), exclusão de conta com senha.
- Sem dados de paciente em URL, log ou mensagem de erro. O cache do app nunca guarda respostas da API.
- Direitos do titular: exportar dados do paciente (PDF), corrigir, excluir paciente e excluir a conta inteira.

## Limites que você precisa conhecer
- O PIN do prontuário protege a **tela**. O conteúdo fica protegido por login, regras do banco e criptografia do provedor, mas **não** tem criptografia de ponta a ponta.
- O lembrete por push depende de um agendador externo chamando a função (passo 3) e só funciona com o app instalado. O HUB não emite recibo fiscal.
- **Prazo de guarda**: as fontes divergem (CFP fala em mínimo de 5 anos; a lei de prontuário fala em 20). O sistema nunca apaga prontuário sozinho. Confirme o prazo com o CRP da psicóloga antes de excluir qualquer paciente.
- **Recibo**: como pessoa física, o recibo válido para o Imposto de Renda é o do app Receita Saúde. O PDF do HUB é só um comprovante.
- Os textos (termo de consentimento, política de privacidade, termos de uso) são **modelos**. A psicóloga deve validar com o CRP ou com assessoria jurídica. Isto não substitui orientação profissional.
- Confira no painel do Supabase como funcionam backups e pausa de projetos no seu plano, e use "Baixar cópia" com frequência.

## Onde mexer
- `estilos/aparencia.css`: todo o visual.
- `scripts/`: um assunto por arquivo (agenda, pacientes, financeiro, relatorios, prontuario, ajustes…).
- `scripts/nuvem.js`: ligação com o Supabase. `scripts/acesso.js`: login e cadastro. `scripts/armazenamento.js`: modo demonstração.
- `banco/`: SQL de criação/atualização e de verificação. `api/`: função da Vercel dos lembretes.
- `scripts/supabase-cliente.js`: biblioteca oficial do Supabase (versão 2.120.0), guardada aqui para não depender de site externo.
