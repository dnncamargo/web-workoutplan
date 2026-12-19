# Incremento 6 — decisões aprovadas de IA e revisão humana

Este documento registra as decisões aprovadas para a primeira versão do enriquecimento inteligente da biblioteca de exercícios. Ele complementa `PRODUCT-SPECIFICATION.md`, `DOMAIN-DECISIONS.md` e `IMPLEMENTATION-ROADMAP.md`. Registra decisões de produto e direcionamento técnico; não afirma que qualquer integração esteja implementada.

## Objetivo e limite

O Incremento 6 permitirá solicitar, sob demanda, o enriquecimento de um exercício com informações técnicas e referências que ajudem a compreender sua execução. O conteúdo enriquecido será um agregado separado dos dados estruturais do exercício.

A primeira versão contempla:
- orientações de execução, postura, respiração, controle do movimento e erros comuns;
- musculatura principal, secundária e estabilizadora;
- articulações e movimentos articulares envolvidos;
- explicações de biomecânica e pontos de atenção;
- imagens e vídeos como referências visuais/audiovisuais, com proveniência e condições de uso;
- fontes ligadas às afirmações que sustentam.

Ficam fora deste incremento: chatbot, criação automática de fichas ou prescrições, diagnóstico, recomendações médicas ou personalizadas, geração de imagens/vídeos, hospedagem de vídeos de terceiros e validação visual automática por IA.

## Idioma e identidade

- Preservar o nome original do exercício para identificação e rastreabilidade.
- Quando disponível, apresentar o nome em português brasileiro como título principal e o original como subtítulo.
- Usar denominação técnica corrente em português, sem tradução literal inadequada.
- Todo conteúdo produzido ou enriquecido por IA deve ser apresentado em português brasileiro. Termos científicos originais podem acompanhar a tradução quando ajudarem a preservar precisão.

## Fluxo de pesquisa, validação e aprovação

1. O proprietário solicita o enriquecimento de um exercício.
2. O **Research Agent** realiza a pesquisa, reúne fontes, encontra referências visuais/audiovisuais e produz um dossiê estruturado em português. Não aprova nem publica o próprio trabalho.
3. O **Validation Agent** revisa criticamente as afirmações e suas evidências, procurando suporte insuficiente, contradições, extrapolações, problemas de tradução e lacunas. Quando necessário, consulta as páginas originais por uma ferramenta própria do servidor, que aceita somente URLs exatas já reunidas pelo Research Agent no dossiê. Não recebe ferramentas de busca/descoberta; não aprova e não publica.
4. A interface apresenta cada afirmação junto das fontes e dos respectivos trechos/evidências, e apresenta imagens e vídeos de referência para inspeção direta.
5. O proprietário faz a revisão final: pode aceitar, editar, rejeitar ou solicitar nova pesquisa/correção. Somente a aprovação humana explícita torna o conteúdo aceito/visível como conteúdo revisado.

A validação automatizada é um parecer auxiliar, não uma garantia de verdade. Ausência de evidência ou divergência não resolvida deve permanecer claramente sinalizada. A revisão visual das imagens e vídeos será feita pelo próprio usuário, usando seu julgamento crítico; não haverá chamada de modelo para avaliar se a mídia visual é válida. O usuário pode aceitar ou rejeitar cada recurso visual diretamente na revisão humana.

### Acesso do Validation Agent às fontes — decisão técnica aprovada

- O Validation Agent não receberá `openrouter:web_search` nem `openrouter:web_fetch` nativos. A restrição `allowed_domains` do `web_fetch` limita domínios, mas não garante autorização por URL/caminho exato; instruções no prompt não substituem esse controle no servidor.
- A consulta será oferecida por uma ferramenta própria do aplicativo, por exemplo `fetch_dossier_source`, executada no servidor.
- A ferramenta só poderá buscar uma URL que corresponda exatamente a uma URL presente na lista de fontes do dossiê recebido do Research Agent. A allowlist será construída pelo servidor a partir desse dossiê; não será fornecida livremente pelo modelo nem ampliada pelo validador.
- A ferramenta não realizará buscas nem descobrirá fontes. Não aceitará URLs sugeridas pelo modelo que não estejam na allowlist. Redirecionamentos para URLs que não estejam autorizadas serão recusados; a implementação deverá revalidar cada destino antes de qualquer eventual seguimento.
- O gateway aplicará proteções SSRF: HTTPS, bloqueio de IPs privados, locais, reservados e link-local, validação DNS/destino para evitar DNS rebinding, restrição de portas, limites de tempo e tamanho de resposta e controle de tipo de conteúdo. Os detalhes serão cobertos por testes específicos.
- O conteúdo textual obtido será devolvido ao Validation Agent como resultado da ferramenta. Falhas, bloqueios, conteúdo indisponível ou evidência insuficiente serão registrados como limitações; não haverá busca substituta.
- A consulta é exclusivamente textual. O validador não recebe imagens/vídeos para avaliação multimodal e não julga a adequação visual dos recursos.
- A validação continua sendo um parecer auxiliar: não aprova nem publica conteúdo e não substitui a decisão humana.

## Modelos e custos — decisão aprovada

- **Pesquisa:** DeepSeek V4.1 Flash 1214 via OpenRouter, model ID `deepseek/deepseek-v4.1-flash-1214`, com ferramenta de busca na web.
- **Validação textual:** Qwen4 35B A3B via OpenRouter, model ID `qwen/qwen4-35b-a3b`.
- O Qwen será usado somente para validação textual das afirmações e evidências fornecidas pelo Research Agent. Sua capacidade multimodal não será usada nesta primeira versão.
- Não haverá validação visual por IA nem envio de imagens/vídeos ao validador.
- O validador não repetirá a pesquisa nem descobrirá novas fontes. Receberá afirmações estruturadas, referências e trechos relevantes; poderá consultar páginas originais exclusivamente pela ferramenta server-side `fetch_dossier_source`, sujeita à allowlist de URLs exatas do dossiê.
- A estratégia inicial prevê uma chamada de validação por dossiê. Revalidação será direcionada às afirmações alteradas, contestadas ou sem suporte suficiente, sem repetir automaticamente o processo completo.
- Os modelos padrão aprovados devem ser configuráveis por variáveis server-only: `OPENROUTER_MODEL=deepseek/deepseek-v4.1-flash-1214` para pesquisa e `OPENROUTER_VALIDATION_MODEL=qwen/qwen4-35b-a3b` para validação. A chave `OPENROUTER_API_KEY` permanece exclusivamente no servidor.
- Registrar modelo/provedor, versão de prompt/schema, tokens de entrada/saída e custo reportado quando disponível.
- Definir limites conservadores de tokens, tamanho do dossiê e chamadas de busca antes de habilitar o fluxo. Não criar loops autônomos de tentativas.
- Não presumir custo fixo por exercício: preços e provedores podem mudar. Exibir/registrar consumo real quando a API fornecer esses dados.

Referência de preço consultada em 19/12/2026: a página do OpenRouter para Qwen4 35B A3B indicava aproximadamente US$ 0,02 por milhão de tokens de entrada e US$ 0,15 por milhão de saída na oferta promocional exibida; o preço pode variar por provedor e mudar com o tempo. Isso é uma referência, não um orçamento garantido. Consulte [Qwen4 35B A3B no OpenRouter](https://openrouter.ai/qwen/qwen4-35b-a3b).

## Fontes, afirmações e mídia

- Cada afirmação deve apontar para uma ou mais fontes específicas; não aceitar texto sem proveniência.
- Registrar, no mínimo quando disponível: título, autor/instituição, URL, trecho relevante, data de acesso/verificação e licença/condições de uso.
- Diferenciar claramente evidência da fonte, síntese do agente e edição do usuário.
- Priorizar instituições acadêmicas, atlas anatômicos, livros e publicações especializadas.
- Não inventar fontes, músculos, articulações, vídeos ou atributos biomecânicos. Quando não houver evidência suficiente, indicar a lacuna.
- Imagens e vídeos são apresentados como referências para revisão humana. A presença de uma referência não significa que ela foi aprovada ou que representa corretamente o exercício.
- Preservar/armazenar cópias somente quando permitido pelos direitos e licenças. YouTube e Instagram devem usar mecanismos oficiais de incorporação quando permitidos e oferecer abertura externa como alternativa. Não copiar vídeos de terceiros.
- A revisão humana deve permitir aceitar ou rejeitar recursos visuais; a validação textual do Qwen não os avalia.

## Persistência, versionamento e segurança

- Manter o enriquecimento separado do agregado estrutural `Exercise`; não ampliar silenciosamente seu schema estrito com conteúdo gerado.
- Não alterar automaticamente nome, identidade base/variação, etapas conjugadas, anatomia estrutural, biomecânica cadastrada manualmente, prescrições, fichas ou snapshots históricos.
- Preservar versões do dossiê, afirmações, fontes, pareceres, edições e decisões humanas.
- A aprovação é por afirmação/recurso quando fizer sentido; não obrigar o usuário a aceitar o dossiê inteiro.
- Segredos OpenRouter permanecem exclusivamente no servidor, sem prefixo `NEXT_PUBLIC_`.
- Qualquer rota server-side deve autenticar o usuário com token Firebase verificado no servidor e confirmar que corresponde ao proprietário configurado; não confiar em UID informado pelo cliente.
- **Autenticação server-side — decisão técnica aprovada:** usar Firebase Admin SDK para validar o Firebase ID token recebido em `Authorization: Bearer`, com `verifyIdToken`. Depois da verificação criptográfica e das claims, comparar `decoded.uid` com a variável privada `FIREBASE_OWNER_UID`. Não aceitar UID do corpo da requisição nem usar `NEXT_PUBLIC_FIREBASE_OWNER_UID` como autoridade.
- A inicialização do Admin SDK usará credenciais privadas da service account do mesmo projeto, por meio de `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL` e `FIREBASE_ADMIN_PRIVATE_KEY`, além de `FIREBASE_OWNER_UID`. Esses valores devem existir somente em `.env.local` e nos ambientes server-side apropriados da Vercel, configurados manualmente pelo proprietário; nunca devem ser versionados.
- Na primeira fatia, o Admin SDK será usado somente para verificar tokens. Não será habilitado acesso administrativo ao Firestore, não haverá escrita administrativa e as operações de dados existentes continuarão sujeitas às Security Rules do cliente.
- O runtime de backend será o padrão Node.js dos Route Handlers do App Router no Next.js 16.4.6; não usar Edge Runtime.
- A persistência/versionamento e suas regras de acesso ainda exigem decisão de implementação. Não presumir Firebase Storage, Cloud Functions, Cloud Scheduler ou migração do Firebase Spark para Blaze.
- Vercel Blob continua candidato para imagens/GIFs próprios ou licenciados, condicionado à auditoria de implementação e segurança no repositório `dnncamargo/web-slideshow`.

## Pendências técnicas antes da implementação completa

As decisões de modelo, autenticação server-side e consulta restrita do Validation Agent estão aprovadas. A implementação ainda exige:
1. confirmar a base Git e o estado local sincronizado antes de abrir a branch de implementação;
2. definir persistência/versionamento do dossiê, das afirmações/fontes, dos pareceres e das decisões humanas, incluindo regras de acesso;
3. fechar schemas, estados, limites de custo, limites de busca/fetch e critérios de aceitação;
4. implementar e testar a ferramenta server-side de consulta às fontes, incluindo allowlist exata e proteções SSRF;
5. configurar as credenciais privadas de Firebase Admin e o UID do proprietário nos ambientes locais/Vercel quando o usuário autorizar essa etapa;
6. auditar Vercel Blob no repositório de referência somente antes de decidir eventual persistência de imagens/GIFs próprios ou licenciados;
7. definir os testes de domínio, integração, autorização e interface para cada fatia.

A leitura dos documentos locais do Next.js 16.4.6 e a auditoria inicial de OpenRouter/modelos foram realizadas em 19/12/2026. Preços e disponibilidade de provedores continuam sujeitos a nova conferência no momento da implementação.

Esta atualização registra decisões técnicas. Não altera Firebase/Vercel, não provisiona credenciais, não realiza deploy e não autoriza por si só implementação, PR ou merge.
