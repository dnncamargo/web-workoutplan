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
3. O **Validation Agent** revisa criticamente as afirmações e suas evidências, procurando suporte insuficiente, contradições, extrapolações, problemas de tradução e lacunas. Pode consultar, por meio de `openrouter:web_fetch`, exclusivamente as URLs já reunidas pelo Research Agent no dossiê para verificar se as páginas originais sustentam as afirmações. Não realiza novas buscas nem descobre fontes/URLs adicionais; não aprova e não publica.
4. A interface apresenta cada afirmação junto das fontes e dos respectivos trechos/evidências, e apresenta imagens e vídeos de referência para inspeção direta.
5. O proprietário faz a revisão final: pode aceitar, editar, rejeitar ou solicitar nova pesquisa/correção. Somente a aprovação humana explícita torna o conteúdo aceito/visível como conteúdo revisado.

A validação automatizada é um parecer auxiliar, não uma garantia de verdade. Ausência de evidência ou divergência não resolvida deve permanecer claramente sinalizada. A revisão visual das imagens e vídeos será feita pelo próprio usuário, usando seu julgamento crítico; não haverá chamada de modelo para avaliar se a mídia visual é válida. O usuário pode aceitar ou rejeitar cada recurso visual diretamente na revisão humana.

### Acesso do Validation Agent às fontes — decisão aprovada

- O validador pode usar `openrouter:web_fetch` somente para consultar URLs que já constem no dossiê produzido pelo Research Agent.
- A orquestração deverá limitar a lista de URLs disponível ao validador às referências recebidas do Research Agent. Não disponibilizar `web_search` nem ferramentas de descoberta de novas fontes nessa etapa.
- A consulta serve para confrontar cada afirmação com o conteúdo da página original, identificar contradições, suporte insuficiente, problemas de tradução e divergências entre a fonte e a síntese do dossiê.
- O validador não deve seguir a consulta para pesquisar outras páginas ou substituir fontes inacessíveis por fontes encontradas por conta própria. Quando uma URL não puder ser consultada ou não sustentar claramente a afirmação, registrar a limitação no parecer.
- A consulta é exclusivamente textual. O validador não recebe imagens/vídeos para avaliação multimodal e não julga a adequação visual dos recursos.
- A validação continua sendo um parecer auxiliar: não aprova nem publica conteúdo e não substitui a decisão humana.

## Modelos e custos — decisão aprovada

- **Pesquisa:** DeepSeek Flash via OpenRouter, com ferramenta de busca na web, sujeito à confirmação da variante/model ID disponível na auditoria e aos testes de qualidade.
- **Validação textual:** Qwen4 35B A3B via OpenRouter, model ID `qwen/qwen4-35b-a3b`.
- O Qwen será usado somente para validação textual das afirmações e evidências fornecidas pelo Research Agent. Sua capacidade multimodal não será usada nesta primeira versão.
- Não haverá validação visual por IA nem envio de imagens/vídeos ao validador.
- O validador não repetirá a pesquisa nem descobrirá novas fontes. Receberá afirmações estruturadas, referências e trechos relevantes; poderá consultar as páginas originais exclusivamente nas URLs do dossiê, usando `openrouter:web_fetch`, para verificar o suporte textual.
- A estratégia inicial prevê uma chamada de validação por dossiê. Revalidação será direcionada às afirmações alteradas, contestadas ou sem suporte suficiente, sem repetir automaticamente o processo completo.
- Model IDs devem permanecer configuráveis por variáveis de ambiente no servidor; os nomes acima são os padrões aprovados para a primeira implementação, sujeitos a verificação de disponibilidade, preço e compatibilidade na auditoria.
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
- A arquitetura de persistência, credenciais Firebase Admin, armazenamento de mídia e autorização ainda exigem auditoria técnica. Não presumir Firebase Storage, Cloud Functions, Cloud Scheduler ou migração do Firebase Spark para Blaze.
- Vercel Blob continua candidato para imagens/GIFs próprios ou licenciados, condicionado à auditoria de implementação e segurança no repositório `dnncamargo/web-slideshow`.

## Pendências técnicas antes de implementar

A decisão de produto está aprovada, mas a implementação ainda depende de:
1. confirmar a base Git e o estado local;
2. auditar a versão real do Next.js e ler a documentação local pertinente antes de criar rotas;
3. auditar OpenRouter, busca web, modelos e limites/preços atuais;
4. decidir autenticação server-side e configuração Firebase Admin sem expor credenciais;
5. decidir persistência/versionamento e regras de acesso;
6. auditar Vercel Blob no repositório de referência, sem assumir que será usado;
7. fechar schemas, estados, limites de custo e testes de domínio/integração/UI.

Nenhuma implementação, alteração de Firebase/Vercel, contratação de serviço, deploy, PR ou merge está autorizada por este documento.
