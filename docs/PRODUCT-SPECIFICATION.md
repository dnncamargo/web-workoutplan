# WorkoutPlan — especificação funcional de referência

Este documento consolida decisões aprovadas de produto. Descreve comportamentos esperados, não funcionalidades já implementadas. As decisões de domínio estão detalhadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md) e [DOMAIN-MODEL.md](DOMAIN-MODEL.md); os contratos mínimos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md).

## 1. Produto e público

WorkoutPlan é uma aplicação pessoal, web e mobile-first cuja função principal é apresentar fichas digitais de treino, orientar sua execução e manter histórico simples das atividades realizadas. Cada pessoa organiza o próprio treinamento com sua conta. O produto não é CRM de treinadores, não gerencia alunos nem agenda atendimentos.

## 2. Experiência e navegação

A experiência prioriza celular. A interface desktop adapta a mesma hierarquia, sem criar um fluxo de produto separado.

- Hoje, sem treino ativo, apresenta treinos disponíveis.
- Hoje, com treino ativo, apresenta seus circuitos até a conclusão.
- Calendário permite consultar o histórico; não há agendamento futuro no modelo inicial.
- Fichas e Exercícios dão acesso às prescrições e à biblioteca.
- Evolução pode apresentar o histórico simples disponível, sem métricas que dependam de dados que o produto não registra.

## 3. Biblioteca de exercícios

A biblioteca contém exercícios executáveis com identidades próprias. Cada exercício tem uma única classificação primária acadêmica (grupo muscular ou músculo individual, no mesmo nível); novos cadastros e salvamentos exigem essa classificação. A ausência é permitida apenas para leitura de registros antigos ainda não classificados. Musculatura secundária/estabilizadora e articulações são informações complementares. Não há relações de exercício-base/variação nem nível intermediário de família. Um exercício existe independentemente de seu uso em ficha. O nome é o único campo de conteúdo obrigatório; dados técnicos, anatômicos e biomecânicos são opcionais.

Um exercício pode ter execução simples ou conjugada. O exercício conjugado é uma única identidade composta por duas ou mais etapas internas nomeadas e ordenadas, com instruções opcionais. Exemplo: supino conjugado 30º com barra e halteres. As etapas são componentes do exercício, não exercícios independentes nem posições separadas na ficha. A identidade conjugada pode ser reutilizada em fichas diferentes.

A anatomia combina catálogos controlados pelo sistema e elementos customizados pelo usuário, com identidades distintas. Grupos musculares e músculos específicos não se confundem; músculos específicos podem ser principal, secundário ou estabilizador. Dados biomecânicos são extensíveis e revisáveis, sem catálogo fechado aprovado.

O cadastro pode conter informações de execução e referência que sejam pertinentes, mas não exige detalhes científicos, mídia ou campos anatômicos em todos os exercícios. Nenhuma integração com IA é requisito do Incremento 2.

## 3.1 Classificação e ordenação da biblioteca

Cada exercício possui uma única classificação primária acadêmica. Grupos musculares e músculos individuais ocupam o mesmo nível, sem relação pai/filho obrigatória. Músculos secundários/estabilizadores e articulações são dados complementares. A biblioteca é agrupada alfabeticamente pela classificação primária e ordenada alfabeticamente pelo nome do exercício dentro de cada grupo. Fichas são listadas alfabeticamente pelo nome. Essas regras de ordenação se aplicam somente às listagens; nunca reordenam circuitos ou exercícios dentro de uma ficha, cuja sequência é personalizada.

## 4. Fichas e circuitos

Ficha é uma prescrição editável e reutilizável, composta por circuitos. Cada circuito contém exercícios em ordem personalizada pelo proprietário. A mesma identidade de exercício pode aparecer em fichas diferentes; a ordem dos circuitos e de suas posições jamais deve ser alterada por ordenação automática.

Para exercício simples, a prescrição da posição pode registrar séries, carga em kg e um único modo de execução: quantidade definida de repetições, falha genérica ou duração em segundos. Para exercício conjugado, cada etapa interna pode ter suas próprias séries, carga e alvo de execução, mantendo a ordem definida no cadastro do exercício. Séries e repetições são inteiros positivos; duração é um inteiro positivo em segundos; carga é um número finito positivo em kg. Não há limites máximos definidos. Para execução bilateral, a carga é simétrica nos dois lados (exemplo: 10/10 kg), sem acompanhamento lateral independente. Drop set registra a carga de referência/máxima e um marcador da técnica, sem armazenar reduções individuais. Cada posição de exercício na ficha recebe uma única marcação de realizado ou parcialmente realizado; em um conjugado, essa marcação abrange todas as etapas. As marcações não determinam a conclusão do treino.

## 5. Seleção, execução e conclusão

Quando o proprietário seleciona uma ficha, é criada uma ocorrência com identidade estável, **selectedOn** (data civil local) e **selectedAt** (instante ISO 8601 UTC), além do snapshot da ficha naquele momento. O snapshot preserva a identidade, o nome e a classificação primária do exercício no momento da seleção, além das etapas, nomes, instruções opcionais e ordem dos exercícios conjugados e das prescrições específicas de cada etapa. Snapshots antigos sem classificação permanecem legíveis e não recebem dados atuais retroativamente. **selectedOn** é a data usada para identificar a atividade; **selectedAt** distingue seleções feitas no mesmo dia sem prescrever a ordenação visual do histórico. Há no máximo uma ocorrência ativa por proprietário. Selecionar novamente a ficha já ativa reabre a mesma ocorrência. Selecionar uma ficha diferente exige confirmação, substitui a anterior sem contar como conclusão e cria uma nova ocorrência.

Não é obrigatório registrar cada série efetivamente executada nem cada mudança de carga. As etapas internas de um conjugado não possuem marcações ou conclusões separadas: o exercício é marcado como uma unidade. A conclusão do treino é independente das marcações por exercício e pode ser manual ou automática na virada da data civil. Na conclusão manual, **completedOn** é a data local da confirmação. Na automática, **completedOn** representa o dia seguinte a **selectedOn**, mesmo quando a persistência acontece somente na retomada posterior do navegador.

## 6. Histórico e calendário

O histórico preserva ocorrências concluídas e seus snapshots mesmo após mudanças nas fichas; várias ocorrências concluídas podem existir na mesma data civil e são relacionadas à data da atividade (**selectedOn**). O proprietário pode corrigir marcações de exercícios após a conclusão, sem reabrir a ocorrência ou alterar seu snapshot estrutural, data ou origem da conclusão. Calendário serve para consulta do histórico, não para planejar ou agendar datas futuras no modelo inicial.

## 7. Transição da data civil

A solução permanece no plano Firebase Spark e não usa Cloud Functions nem Cloud Scheduler. Datas de treino usam a data civil local do dispositivo com semântica `YYYY-MM-DD`, sem deslocamento causado por conversão UTC. O cliente reconcilia a conclusão automaticamente, de forma idempotente, usando o padrão de data civil do `web-hubsocial`. Com o navegador fechado ou suspenso, a conclusão é persistida quando a aplicação for retomada.

## 8. Acesso e privacidade

Não há fluxo separado de rascunho/publicação no modelo inicial. Fichas disponíveis e circuitos podem ser visualizados publicamente por uma representação segura, contendo nomes e etapas conjugadas e prescrições necessários à exibição, sem **ownerId** ou dados pessoais. Edição, seleção de treino, marcações e conclusão são privadas ao proprietário autenticado. Histórico e informações pessoais não são expostos por leitura pública. Como Security Rules não filtram campos individuais de um documento, documentos acessíveis publicamente não podem conter dados privados. Interface e configuração pública do Firebase não são mecanismos de autorização.

## 9. Limites aprovados

Não fazem parte do escopo aprovado: cronômetro integrado obrigatório; botão “Change Side”; registro individual de séries e alterações de carga; avaliação/escala de qualidade de repetições; tipos específicos de falha; etapas detalhadas de drop set; marcações ou conclusão independentes das etapas de um conjugado; automação da execução conjugada; bi-sets/tri-sets automatizados; rodadas, circuitos automatizados ou descanso com controle de execução; métricas baseadas em dados que o usuário não registra; agendamento futuro; infraestrutura paga para tarefas agendadas. Recomendações anteriores não listadas como decisão aprovada não devem ser convertidas em requisito.


## 10. Enriquecimento inteligente e governança de conteúdo (Incremento 6 — decisões aprovadas)

Esta seção registra decisões de produto para orientar o Incremento 6. Não significa que os recursos estejam implementados nem fecha escolhas técnicas.

### 10.1 Títulos e idioma

- Um exercício poderá manter dois títulos: nome original e nome em português brasileiro.
- O nome original será preservado para identificação e rastreabilidade; o nome em português será o título principal na interface, com o original como subtítulo.
- A denominação em português deve ser tecnicamente adequada, não uma tradução literal automática de nomes próprios.
- A ordenação alfabética da biblioteca deverá considerar o nome em português quando disponível.
- Todo conteúdo produzido ou enriquecido por IA será apresentado em português brasileiro, mesmo quando a pesquisa ocorrer em outro idioma. Isso inclui descrições, dicas, anatomia, biomecânica, legendas e explicações de mídia. Termos científicos originais podem acompanhar a tradução quando necessários à precisão.

### 10.2 Pesquisa, validação e aprovação humana

O fluxo de enriquecimento terá dois agentes com responsabilidades separadas:

- **Research Agent:** usa DeepSeek Flash via OpenRouter e busca na web para pesquisar fontes confiáveis, reunir evidências, localizar recursos e produzir um dossiê estruturado em português. Não aprova nem publica o próprio trabalho.
- **Validation Agent:** usa Qwen4 35B A3B (`qwen/qwen4-35b-a3b`) via OpenRouter para revisar textualmente as afirmações e as evidências fornecidas pelo Research Agent. Não repete a pesquisa completa, não aprova nem publica.
- A validação automatizada cobre texto, fontes, coerência anatômica/biomecânica, traduções e lacunas de evidência. Não haverá validação visual por IA na primeira versão.
- Imagens e vídeos serão apresentados ao usuário junto às informações relacionadas para avaliação visual direta. O usuário decide se cada recurso é adequado, sem chamada multimodal adicional.

A validação por outro agente é um parecer auxiliar, não uma garantia de verdade. Ausência de evidência ou divergência não resolvida mantém o conteúdo pendente.

O usuário é o responsável pela aprovação editorial e visual. Pode discordar dos agentes, editar, rejeitar, solicitar nova pesquisa/correção ou consultar professores. Pareceres de professores podem ser registrados pelo usuário; não é necessário criar contas específicas para eles na primeira versão. Nenhum agente pode publicar ou aprovar automaticamente conteúdo pendente.

Para reduzir custos, o validador recebe somente afirmações estruturadas, referências e trechos relevantes, sem executar uma segunda pesquisa. A estratégia inicial prevê uma chamada de validação por dossiê; revalidações devem ser direcionadas às afirmações alteradas, contestadas ou sem suporte. Tokens e custos reportados devem ser registrados quando disponíveis, com limites conservadores de entrada, saída e chamadas de busca. Modelos permanecem configuráveis no servidor.

### 10.3 Sinalização e correção

A interface oferecerá “Sinalizar como incorreta” junto ao conteúdo do exercício. A sinalização não exigirá justificativa. Categorias sugeridas: informação incorreta; erro anatômico/biomecânico; fonte inadequada; erro de tradução; mídia inadequada; outro. Campo de observação opcional.

A sinalização será vinculada à afirmação ou recurso específico, sem invalidar todo o enriquecimento desnecessariamente. O fluxo registra a versão contestada, encaminha para pesquisa/correção, exige nova validação e devolve a decisão ao usuário. O usuário também poderá corrigir diretamente ou registrar parecer especializado. Versões, justificativas, responsáveis, datas e fontes devem permanecer rastreáveis.

### 10.4 Fontes e recursos de mídia

Priorizar fontes confiáveis e didáticas, como instituições acadêmicas, atlas anatômicos, livros e publicações especializadas. Registrar autoria/instituição, endereço original, licença/condições de uso, datas de incorporação e verificação, e relação com as afirmações sustentadas.

Preservar cópias de textos e arquivos somente quando os direitos permitirem. A indisponibilidade de uma fonte deve levar à sinalização e busca de alternativa, sem substituição silenciosa de conteúdo aprovado.

- Imagens e GIFs próprios ou licenciados poderão ser armazenados em serviço de objetos, tendo Vercel Blob como candidato sujeito à auditoria. GIF é opcional e só será incorporado quando confiável, didático e licenciado.
- Vídeos do YouTube e Instagram serão tratados como referências externas, incorporadas por mecanismos oficiais quando permitido, com opção de abrir na plataforma. Não copiar ou hospedar vídeos de terceiros para contornar restrições.
- A arquitetura deve separar dados do exercício, conteúdo enriquecido, fontes/proveniência e arquivos de mídia.

### 10.5 Modelos, custos e revisão visual

As decisões aprovadas de modelo e custo estão detalhadas em [AI-ENRICHMENT-DECISIONS.md](AI-ENRICHMENT-DECISIONS.md). Resumo: DeepSeek Flash para pesquisa; Qwen4 35B A3B para validação textual; sem validação visual automática; revisão visual feita pelo usuário. O validador não repete a pesquisa, e o consumo deve ser limitado e registrado.

### 10.6 Limites e decisões técnicas pendentes

A escolha final de armazenamento, provedores, custos, formatos, limites, periodicidade de verificação, contratos, segurança e estratégia de atualização depende de auditoria técnica e decisão específica. O plano Firebase permanece Spark. Não presumir Firebase Storage, Cloud Functions, Cloud Scheduler ou serviços pagos adicionais.

A auditoria deverá incluir a implementação de Vercel Blob no repositório de referência dnncamargo/web-slideshow e testes de CRUD completo, MIME real, integridade, autorização, isolamento entre usuários, falhas e consistência entre metadados e arquivos. Nenhuma implementação deve começar antes de AUDIT / EVIDENCE / DECISION.
