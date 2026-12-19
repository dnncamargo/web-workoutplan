# WorkoutPlan — sistema visual e layout canônico

Este documento é a **fonte normativa da linguagem visual e da organização das interfaces do WorkoutPlan**. Define cores, tipografia, medidas, componentes, estados, responsividade, posicionamento e composição das telas. Toda implementação visual nova ou alterada deve seguir este contrato.

O documento trata da apresentação e da interação visual. Requisitos funcionais, regras de domínio, permissões e comportamento dos dados continuam definidos pela [especificação do produto](PRODUCT-SPECIFICATION.md), pelo [modelo de domínio](DOMAIN-MODEL.md), pelas [decisões de domínio](DOMAIN-DECISIONS.md) e pelos [contratos do Incremento 2](INCREMENT-2-CONTRACTS.md).

Os exemplos de composição são referências canônicas, não afirmações de que as telas já estejam implementadas.

## 1. Princípios visuais

A interface deve ser:

- **Clara:** fundo claro, superfícies distinguíveis e leitura imediata.
- **Sóbria:** índigo e azul-cobalto como identidade, sem saturação decorativa excessiva.
- **Compacta:** informação relevante visível sem criar painéis altos ou rolagem desnecessária.
- **Consistente:** um mesmo tipo de ação ou informação conserva aparência e comportamento em todas as telas.
- **Mobile-first:** celular é a referência de composição; tablet e desktop ampliam o espaço sem criar outro produto.
- **Acessível:** contraste, foco visível, alvos de toque e estados não dependentes exclusivamente de cor.
- **Funcional:** animações, sombras e efeitos só aparecem quando ajudam a compreender hierarquia, estado ou ação.

A estética padrão é minimalista e técnica. Não usar serifas, excesso de cantos arredondados, sombras pesadas, gradientes decorativos ou grandes áreas coloridas sem função.

## 2. Tema e tokens de cor

O tema canônico inicial é claro. Novos temas, incluindo dark mode, exigem decisão própria; não derivar uma paleta escura automaticamente.

### 2.1 Cores estruturais

| Token | Valor | Aplicação |
|---|---|---|
| `--color-background` | `#F7F8FC` | Fundo geral da aplicação |
| `--color-surface` | `#FFFFFF` | Cartões, campos, menus e painéis |
| `--color-surface-muted` | `#F0F2F8` | Áreas secundárias e agrupamentos internos |
| `--color-surface-selected` | `#EEF1FA` | Superfície de item selecionado |
| `--color-text-primary` | `#182033` | Títulos e texto principal |
| `--color-text-secondary` | `#5F6B7A` | Descrições, metadados e legendas |
| `--color-text-disabled` | `#8B95A5` | Texto desabilitado, sem usá-lo para conteúdo essencial |
| `--color-text-inverse` | `#FFFFFF` | Texto sobre superfícies escuras |
| `--color-border` | `#DCE2EC` | Contornos padrão |
| `--color-border-subtle` | `#E7EAF1` | Divisores e contornos de baixa ênfase |

### 2.2 Identidade e interação

| Token | Valor | Aplicação |
|---|---|---|
| `--color-primary` | `#3F51B5` | Ação principal, seleção e navegação ativa |
| `--color-primary-hover` | `#35449B` | Hover da ação principal |
| `--color-primary-pressed` | `#293780` | Estado pressionado |
| `--color-primary-soft` | `#EEF1FA` | Fundo suave de seleção e destaque |
| `--color-accent` | `#2563EB` | Azul-cobalto de apoio, links e destaques pontuais |
| `--color-focus` | `#35449B` | Anel de foco visível |

Índigo é a cor de identidade e ação primária. Azul-cobalto é complementar; não deve competir com o índigo em todos os componentes. Um elemento interativo primário deve ter um sinal visual dominante, não dois destaques simultâneos.

### 2.3 Cores semânticas

| Token | Valor | Uso |
|---|---|---|
| `--color-success` | `#177245` | Conclusão e confirmação |
| `--color-warning` | `#A15C00` | Atenção e situações que exigem revisão |
| `--color-danger` | `#B42318` | Erro, exclusão e ação destrutiva |
| `--color-info` | `#2563EB` | Informação e orientação |

Os fundos semânticos devem ser claros e discretos, mantendo texto e ícone legíveis. Cor não substitui rótulo, ícone, estado textual ou outro sinal perceptível.

Não usar verde como cor genérica de destaque, vermelho para simples seleção ou amarelo para decoração.

## 3. Tipografia

### 3.1 Família tipográfica

Família principal: **Inter**, com fallback sans-serif do sistema:

`Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

Não utilizar fontes serifadas. A implementação deve primeiro verificar os recursos tipográficos já disponíveis no repositório. A adoção deste documento não autoriza adicionar dependência, baixar fontes ou introduzir arquivos externos sem necessidade e revisão própria.

### 3.2 Escala tipográfica

| Token | Tamanho | Peso | Line-height | Aplicação |
|---|---:|---:|---:|---|
| `--font-page-title` | 24 px | 650 | 30 px | Título principal da tela |
| `--font-section-title` | 18 px | 600 | 24 px | Título de seção |
| `--font-card-title` | 16 px | 600 | 22 px | Título de cartão e item |
| `--font-body` | 14 px | 400 | 20 px | Texto principal |
| `--font-body-strong` | 14 px | 600 | 20 px | Texto principal enfatizado |
| `--font-secondary` | 13 px | 400 | 18 px | Descrições e metadados |
| `--font-caption` | 12 px | 400 | 16 px | Legendas e rótulos auxiliares |
| `--font-metric` | 24 px | 650 | 28 px | Progresso e número em destaque |

Usar os pesos 400, 500, 600 e 650. Não aplicar bold em parágrafos inteiros. Títulos devem ser curtos e descritivos, sem caixa alta decorativa.

### 3.3 Números e conteúdo

- Medidas, séries, repetições, cargas, duração e progresso devem usar algarismos tabulares quando disponíveis.
- Unidades devem permanecer visualmente próximas do valor: `10 kg`, `30 s`, `3 séries`.
- Metadados devem ter menor contraste que o conteúdo principal, mas permanecer legíveis.
- Texto corrido deve buscar largura de leitura próxima de 68 caracteres por linha.
- Evitar truncamento de nome de exercício. Quando faltar espaço, quebrar a linha; limitar linhas somente em metadados ou prévias secundárias.

## 4. Escala de espaçamento

A unidade de composição é 4 px. Usar os seguintes tokens:

| Token | Valor | Uso típico |
|---|---:|---|
| `space-1` | 4 px | Distância mínima entre elementos relacionados |
| `space-2` | 8 px | Espaçamento compacto |
| `space-3` | 12 px | Espaçamento interno curto |
| `space-4` | 16 px | Padding padrão |
| `space-5` | 20 px | Separação intermediária |
| `space-6` | 24 px | Separação entre grupos |
| `space-8` | 32 px | Separação entre seções |
| `space-10` | 40 px | Separação ampla |
| `space-12` | 48 px | Espaço especial |
| `space-16` | 64 px | Separação excepcional em desktop |

Regras de aplicação:

- Campos, botões e cartões usam padding interno de 12 a 16 px, conforme densidade.
- Itens compactos de lista usam 12 px.
- Blocos de conteúdo principal usam 16 px.
- Entre título e descrição usar 4 a 8 px.
- Entre grupos relacionados usar 12 a 16 px.
- Entre seções principais usar 24 px no celular e 32 px em telas maiores.
- Não acumular margens do contêiner com margens individuais dos filhos. O espaçamento do grupo deve ser controlado por um único mecanismo.

## 5. Larguras, grid e breakpoints

### 5.1 Breakpoints canônicos

| Faixa | Perfil |
|---|---|
| 0–479 px | Celular compacto |
| 480–767 px | Celular amplo |
| 768–1023 px | Tablet |
| 1024–1279 px | Desktop |
| 1280 px ou mais | Desktop amplo |

As transições devem ocorrer quando a composição precisar mudar, não apenas para seguir um breakpoint. Não criar diferenças funcionais entre faixas.

### 5.2 Margens e largura do conteúdo

| Perfil | Margem lateral de referência |
|---|---:|
| Celular | 16 px |
| Tablet | 24 px |
| Desktop | 32 px |

- Largura máxima do conteúdo principal: 1.200 px.
- Formulários e leituras densas: largura ideal entre 560 e 680 px.
- Conteúdo longo não deve ocupar toda a largura do monitor.
- Grids devem respeitar o espaço mínimo legível de cada cartão; não comprimir textos para manter mais colunas.
- Em celular muito estreito, preferir uma coluna a cartões ilegíveis.

### 5.3 Grid

- Celular: uma ou duas colunas conforme largura e conteúdo; cartões de treino podem usar duas colunas a partir de 360 px quando seus textos couberem.
- Tablet: até duas colunas para conteúdo geral.
- Desktop: duas ou três colunas conforme densidade e finalidade.
- Listas de execução e histórico podem usar largura única para manter sequência e leitura.
- O alinhamento dos cartões de uma mesma grade deve ser consistente.

## 6. Bordas, raios e superfícies

### 6.1 Raios

| Elemento | Raio |
|---|---:|
| Badge compacto | 4 px |
| Campo e botão | 6 px |
| Cartão | 8 px |
| Modal e painel flutuante | 12 px |
| Pílula | 999 px, uso excepcional |

Não usar raio excessivo em cartões, botões ou campos. O formato pílula fica reservado a indicadores pequenos e controles em que o formato comunica claramente uma categoria.

### 6.2 Contornos

| Uso | Espessura |
|---|---:|
| Borda comum | 1 px |
| Divisor | 1 px |
| Borda de seleção | 1 px |
| Anel de foco | 2 px |
| Estado de erro | 1 px |

Usar `--color-border` em contornos comuns e `--color-border-subtle` em divisores. A seleção pode combinar fundo suave e borda de identidade; não deve depender só de uma mudança de cor pouco perceptível.

### 6.3 Sombras

A linguagem padrão é sem sombra ou com sombra muito discreta. Sombras são reservadas para elementos que flutuam sobre o conteúdo:

- Menu e popover: sombra leve.
- Bottom sheet e modal: sombra moderada, acompanhada por overlay.
- Cartões comuns: sem sombra; usar superfície e borda.
- Não simular profundidade em todos os elementos.

## 7. Ícones e imagens

### 7.1 Ícones

- Biblioteca visual: Lucide, no estilo outline.
- Tamanhos padrão: 16 px (compacto), 20 px (padrão) e 24 px (destaque).
- Traço consistente, preferencialmente 1.75 a 2 px.
- Ícone deve ter significado reconhecível e permanecer consistente em todas as telas.
- Não misturar ícones outline, preenchidos, 3D ou emoji como linguagem principal.
- Ícone sem texto deve ter nome acessível e alvo de interação de pelo menos 44 × 44 px.
- Indicadores de estado podem usar ícone preenchido somente quando o sistema visual definir explicitamente essa exceção.

### 7.2 Imagens de exercícios

- A imagem serve como prévia visual da execução, não como decoração.
- Usar recorte consistente, preferencialmente 16:9 em prévias horizontais.
- Evitar imagens muito altas que empurrem a prescrição e o check para fora da área inicial.
- Em cartões ativos, a prévia deve ter altura máxima de referência de 132 px no celular.
- Exercício conjugado pode apresentar uma prévia geral e, abaixo, as etapas em linhas ordenadas.
- Se não houver imagem, usar um placeholder neutro com ícone ou indicação textual. Não usar imagens aleatórias como substituição.
- A imagem não substitui instruções escritas e não deve reproduzir autoplay.

## 8. Botões e ações

### 8.1 Hierarquia

| Tipo | Aparência | Uso |
|---|---|---|
| Primário | Fundo índigo, texto branco | A ação principal do contexto |
| Secundário | Fundo branco, borda neutra | Ação complementar |
| Terciário | Sem fundo, texto índigo | Ação auxiliar e navegação contextual |
| Destrutivo | Texto/fundo vermelho discreto | Exclusão e ações irreversíveis |

Cada região deve ter no máximo uma ação primária visualmente dominante. Não estilizar toda ação como botão primário.

### 8.2 Dimensões

| Variante | Altura visual | Aplicação |
|---|---:|---|
| Compacta | 36 px | Ferramentas densas e ações secundárias em desktop |
| Padrão | 44 px | Botões e controles comuns |
| Principal | 48 px | Ação principal em celular |

A área interativa real não deve ser inferior a 44 × 44 px em controles usados por toque. Um botão visualmente compacto pode ter área clicável maior, sem alterar o alinhamento do conteúdo.

Padding horizontal de referência: 12 px na variante compacta, 16 px na padrão e 20 px na principal. Botões com ícone devem manter distância de 8 px entre ícone e rótulo.

### 8.3 Estados

- **Default:** aparência base definida pelo tipo.
- **Hover:** alteração discreta de fundo ou borda; não depender dela em dispositivos de toque.
- **Pressed:** escurecimento leve ou deslocamento visual mínimo, sem mudar dimensões.
- **Focus-visible:** anel de 2 px com contraste perceptível e afastamento de 2 px.
- **Disabled:** aparência atenuada e sem resposta à interação; não comunicar indisponibilidade apenas por opacidade.
- **Loading:** preservar largura e rótulo sempre que possível, com indicador de carregamento e prevenção de duplo envio.
- **Selected:** fundo suave, borda e estado textual/semântico.
- **Destructive:** usar somente para ação realmente destrutiva; pedir confirmação quando aplicável ao fluxo.

## 9. Campos, seletores e controles

- Altura padrão de campo: 44 px; campo multilinha cresce conforme o conteúdo.
- Fundo branco, borda de 1 px e raio de 6 px.
- Rótulo acima do campo, 13 px, peso 500 ou 600.
- Descrição ou ajuda abaixo, 12 a 13 px.
- Espaço entre rótulo e campo: 6 px.
- Espaço entre campos: 16 px.
- Placeholder não substitui rótulo.
- Erro aparece próximo do campo, com texto explícito e contorno sem deslocar excessivamente o layout.
- Estado desabilitado deve permanecer legível.
- Foco deve ser visível por teclado e tecnologias assistivas.

Checkboxes e seletores devem ter área de toque adequada. O desenho do controle pode ser compacto, mas a área interativa deve respeitar 44 × 44 px. Não utilizar controles puramente visuais ou sem rótulos acessíveis.

## 10. Badges, indicadores e progresso

- Badges têm fundo de baixa saturação, texto de 12 px e raio de 4 px.
- Usar badges para estados ou categorias curtas, não para decorar títulos.
- Não repetir em badge um status que já esteja claramente escrito ao lado.
- Estados de exercício: não marcado, realizado e parcialmente realizado.
- Progresso global deve apresentar quantidade textual e barra visual; exemplo: “2 de 6”.
- A barra de progresso tem altura de 6 px, trilho neutro e preenchimento índigo.
- Não usar porcentagem como único indicador.
- O estado de conclusão deve ter símbolo e texto; verde é semântico, não a única evidência.

## 11. Cartões, listas e carrosséis

### 11.1 Cartões

- Fundo branco, borda de 1 px, raio de 8 px.
- Padding padrão de 16 px; cartões compactos podem usar 12 px.
- Título de 16 px, texto secundário de 13 px.
- Espaçamento interno controlado por grupos.
- Sem sombra permanente.
- Áreas clicáveis devem ser claras; controles internos não podem provocar navegação acidental do cartão inteiro.

### 11.2 Listas

- A ordem deve ser evidente.
- Separadores discretos são preferidos a cartões individuais quando os itens fazem parte de uma sequência.
- Cada linha deve manter alinhamento estável entre ícone, nome, metadados e ação.
- Ações contextuais não devem deslocar o conteúdo ao aparecerem.
- Texto essencial quebra linha; somente conteúdo auxiliar pode ser truncado.

### 11.3 Carrossel Foco

O carrossel é a visualização padrão durante um treino ativo.

- Um cartão principal por vez, com uma prévia do próximo cartão visível.
- Largura de referência do cartão: aproximadamente 86% da área útil do carrossel, com intervalo de 12 px.
- Rolagem horizontal com encaixe (snap) e gesto natural.
- A posição atual deve ser perceptível por conteúdo, não somente por pequenos pontos.
- Exercícios não concluídos aparecem antes dos concluídos; a ordem original é preservada dentro de cada grupo.
- Reordenar a apresentação não altera a ordem canônica da ficha, do circuito ou do snapshot.
- A ação de concluir pertence ao cartão atual.
- Uma vez concluído, o cartão passa à região final do carrossel sem animação longa.

### 11.4 Quadro Kanban

A visualização Quadro é alternativa ao Foco e usa as mesmas marcações.

- Categorias: **A fazer** e **Feitos**.
- No celular, cada categoria é uma faixa horizontal própria, com rolagem horizontal independente.
- Em desktop, as categorias podem ocupar colunas lado a lado.
- A mudança de categoria decorre da marcação e não cria uma nova execução ou posição.
- Um exercício conjugado permanece em um único cartão com um único check.
- A ordem original é preservada dentro de cada categoria.
- Foco e Quadro sempre representam o mesmo estado.

## 12. Navegação e estrutura da aplicação

### 12.1 Navegação principal

Destinos principais:

- Hoje
- Fichas
- Exercícios
- Histórico

No celular, usar barra inferior fixa, com ícone e rótulo. Altura visual de referência: 64 px, além da área segura inferior do dispositivo. O item ativo usa índigo e texto com contraste suficiente; os demais usam cor secundária.

Em tablet e desktop, a navegação pode migrar para a faixa superior, mantendo destinos, ordem e hierarquia. Não criar uma navegação funcional diferente por tamanho de tela.

Durante a execução de um treino, ocultar a navegação global para liberar espaço e reduzir saídas acidentais. O contexto do treino deve ter cabeçalho próprio e ação de saída ou conclusão coerente com as regras do produto.

### 12.2 Cabeçalho

- Altura de referência no celular: 56 px.
- Marca/nome do produto e ação de conta na área pública autenticada.
- Em telas internas, título contextual e ações realmente necessárias.
- Não repetir título em cabeçalho e conteúdo sem uma função clara.
- Cabeçalho fixo somente quando necessário; não ocupar altura excessiva.

### 12.3 Contêiner principal

- Centralizado em desktop, com largura máxima de 1.200 px.
- Padding horizontal conforme os tokens responsivos.
- Fluxos de leitura usam largura limitada.
- Seções mantêm hierarquia vertical clara e espaçamento consistente.
- Não usar painéis de estatísticas ou widgets decorativos antes do conteúdo principal.

## 13. Layout canônico das telas

Esta seção define composição e hierarquia esperadas. A implementação pode ajustar detalhes após auditoria dos componentes existentes, mas não deve contrariar os princípios e contratos abaixo sem uma decisão explícita.

### 13.1 Hoje sem treino ativo

Hierarquia:

1. Cabeçalho compacto.
2. Título “Hoje”.
3. Orientação curta para selecionar um treino.
4. Grade de treinos disponíveis.
5. Navegação principal no rodapé do celular.

Cartão de treino:

- Nome da ficha.
- Descrição curta ou agrupamento muscular, se existir.
- Quantidade de exercícios.
- Ação “Iniciar”.
- Não exigir imagem decorativa.
- Duas colunas em celulares a partir de 360 px quando o conteúdo permanecer legível; uma coluna em telas menores.
- Em telas maiores, permitir duas ou três colunas, sem esticar excessivamente os cartões.

A lista de treinos deve ser a protagonista. Não acrescentar calendário, gráfico, estatísticas ou painel de evolução acima dela.

Se houver muitos treinos, a página pode rolar. A meta é evitar altura desnecessária e não prometer que todo conteúdo caberá em uma única tela independentemente da quantidade de fichas.

### 13.2 Hoje com treino ativo

Hierarquia, nesta ordem:

1. Cabeçalho do treino, com nome e estado “Em andamento”.
2. Progresso global, com quantidade e barra.
3. Seletor horizontal de circuito.
4. Controle de modo Foco/Quadro.
5. Área principal de exercícios.
6. Ação fixa “Finalizar treino”.

O seletor de circuito deve ser compacto, horizontal e permitir reconhecer o circuito atual. Não apresentar todos os circuitos empilhados na mesma página.

No modo Foco, a área principal usa o carrossel. No modo Quadro, apresenta as categorias A fazer e Feitos. A troca de modo não altera dados ou marcações.

O botão “Finalizar treino” permanece acessível na parte inferior, respeitando a safe area. A conclusão do treino continua independente de todos os exercícios estarem marcados.

O conteúdo deve priorizar a dobra inicial do celular, mas pode rolar verticalmente em aparelhos pequenos ou quando o cartão exigir mais espaço. Não esconder informação ou reduzir texto a ponto de prejudicar a execução apenas para evitar rolagem.

### 13.3 Cartão de exercício simples

Conteúdo, na ordem:

1. Prévia visual ou placeholder.
2. Nome do exercício.
3. Prescrição: séries, carga e alvo, quando informados.
4. Instrução auxiliar, quando existir.
5. Ação de realizado ou parcialmente realizado.

A prévia deve ser suficientemente visível para orientar, mas não ocupar mais espaço que o nome, a prescrição e a ação. As informações não disponíveis não devem gerar linhas vazias ou placeholders redundantes.

### 13.4 Cartão de exercício conjugado

O conjugado é uma única unidade visual e funcional na ficha.

- Nome do exercício no cabeçalho.
- Identificação visual discreta “Conjugado”, quando útil.
- Prévia geral quando houver mídia apropriada.
- Etapas internas exibidas em sequência, com numeração ou ordem explícita.
- Cada etapa pode exibir seu nome, instrução e prescrição própria.
- Etapas podem ser visualizadas sem transformá-las em cartões de exercício independentes.
- Um único check conclui ou marca parcialmente o exercício inteiro.
- Não apresentar controles de conclusão por etapa.

### 13.5 Fichas

A tela Fichas apresenta fichas disponíveis em lista ou grade responsiva. O cartão deve destacar nome, resumo de circuitos/exercícios quando disponível e ação contextual. Visualização e edição devem ser distintas e claramente identificadas.

Na edição, circuitos são seções ordenadas e as posições de exercícios são linhas ou cartões compactos. Exercícios conjugados exibem suas etapas dentro da posição, sem aumentar artificialmente a quantidade de exercícios do circuito.

Formulários devem preferir agrupamentos curtos, rótulos explícitos e uma ação principal persistente somente quando a extensão do formulário justificar.

### 13.6 Biblioteca de exercícios

A biblioteca deve favorecer busca, leitura e identificação rápida.

- Campo de busca no topo da área de conteúdo.
- Lista ou grade conforme largura.
- Nome do exercício como informação principal.
- Indicação discreta de base/variação.
- Identificação de exercício conjugado quando aplicável.
- Prévia visual, se existente.
- Detalhes anatômicos e biomecânicos são secundários e não devem dominar o cartão.
- A tela não pode exigir o preenchimento de campos técnicos como condição para cadastrar o exercício quando o domínio os define como opcionais.

### 13.7 Histórico

O histórico privilegia a consulta por data e a leitura dos treinos concluídos.

- Cabeçalho e navegação de período compactos.
- Agrupamento por data da atividade.
- Cartões/linhas com ficha, data e resumo disponível.
- Detalhes abrem o snapshot preservado, incluindo a apresentação das etapas conjugadas.
- Não criar gráficos ou métricas que dependam de dados que o produto não registra.
- Calendário, quando utilizado, é instrumento de consulta, não de agendamento futuro.

## 14. Modais, menus e painéis

### 14.1 Modal

- Largura máxima de referência: 480 px.
- No celular, usar margens laterais de 16 px e largura disponível.
- Raio de 12 px.
- Fundo branco e sombra moderada.
- Overlay escurece discretamente o restante da interface.
- Título, conteúdo e ações devem ter separação clara.
- Ação primária e ação de cancelar devem permanecer identificáveis.
- Não usar modal para conteúdo que exige rolagem extensa quando uma tela própria for mais adequada.

### 14.2 Bottom sheet

No celular, detalhes complementares de exercício e ações contextuais podem abrir em bottom sheet.

- Raio superior de 12 px.
- Alça visual discreta quando houver gesto de arraste.
- Altura conforme o conteúdo, com limite e rolagem interna.
- Cabeçalho e ação de fechar sempre reconhecíveis.
- Não bloquear a navegação sem necessidade.

### 14.3 Menus e popovers

- Superfície branca, borda sutil e sombra leve.
- Itens com altura mínima de 40 px e área de toque adequada.
- Rótulos curtos, ícones alinhados e separadores somente quando agruparem ações.
- Fechamento por seleção, clique externo ou tecla Escape, conforme o tipo de controle.

## 15. Feedback, transições e movimento

| Situação | Feedback visual |
|---|---|
| Hover | Mudança discreta de fundo ou borda |
| Pressionado | Escurecimento curto, sem deslocamento de layout |
| Selecionado | Borda e superfície suave |
| Concluído | Símbolo e texto de sucesso |
| Parcial | Estado textual distinto de concluído |
| Erro | Mensagem próxima ao elemento e contorno semântico |
| Carregamento | Indicador discreto; evitar saltos dimensionais |
| Modal aberto | Overlay e foco contido no diálogo |

Duração de transições comuns: 140 a 180 ms. Usar curvas suaves e evitar movimentos que alterem a posição de conteúdo próximo.

Respeitar `prefers-reduced-motion`: reduzir ou remover transições não essenciais. Ações importantes não podem depender de animação para comunicar resultado.

### 15.1 Avisos e confirmações

Todos os avisos apresentados pela aplicação devem manter o mesmo padrão visual e semântico, independentemente da tela ou do fluxo.

- Mensagens inline usam o componente compartilhado `InlineNotice`.
- Variantes permitidas: `error`, `success`, `warning` e `info`.
- Erros usam semântica assertiva (`role="alert"`); sucesso, atenção e informação usam anúncio de estado (`role="status"`).
- O conteúdo deve explicar o que ocorreu e, quando possível, indicar a próxima ação. Não depender apenas da cor para comunicar o estado.
- Manter fundo semântico claro, contorno de 1 px, raio de controle e tipografia secundária; usar os tokens de cor definidos neste documento.
- Mensagens de carregamento e estados vazios continuam usando seus componentes próprios, não devem ser convertidos artificialmente em avisos.

Confirmações de ações destrutivas usam diálogo modal integrado à identidade visual do aplicativo, nunca as caixas nativas do navegador (`window.alert`, `window.confirm` ou `window.prompt`). O diálogo deve apresentar título, objeto afetado, consequência da ação e ações explícitas de cancelar e confirmar. O cancelamento e a tecla Escape não podem executar a operação. A ação destrutiva usa a hierarquia visual destrutiva definida na seção 8.

## 16. Acessibilidade e interação

- Contraste textual mínimo conforme WCAG AA como referência de implementação.
- Navegação completa por teclado.
- Foco visível em todos os controles interativos.
- Ordem de tabulação coerente com a ordem visual.
- Controles com nomes acessíveis.
- Área de toque mínima de 44 × 44 px sempre que possível.
- Cor nunca é o único meio de diferenciar estados.
- Não usar tamanho de fonte inferior a 12 px para informação essencial.
- Mensagens de erro devem explicar o problema e, quando possível, como corrigi-lo.
- Imagens instrutivas precisam de texto alternativo adequado; imagens meramente decorativas não devem gerar ruído a leitores de tela.
- Carrossel deve permitir navegação por gesto e controles acessíveis; o foco do teclado não pode ficar preso em itens fora de vista.
- Respeitar zoom do navegador e ampliação de texto sem sobreposição ou corte de ações.

## 17. Posicionamento e camadas

Quando houver elementos fixos ou flutuantes, usar esta ordem de camadas lógica:

| Camada | Ordem de referência | Exemplos |
|---|---:|---|
| Conteúdo | 0 | Texto, listas e cartões |
| Elementos sticky | 10 | Cabeçalho ou seletor persistente |
| Elementos flutuantes | 20 | Menu contextual e popover |
| Overlay | 30 | Fundo de modal |
| Modal/bottom sheet | 40 | Diálogo e painel |
| Feedback global | 50 | Toast e aviso transitório |

Não introduzir valores arbitrários de z-index em cada componente. A implementação deve centralizar a escala de camadas.

Elementos fixos devem considerar safe areas de dispositivos móveis e não cobrir campos, conteúdo ou ações. A rolagem deve permanecer no contêiner esperado, sem criar rolagens aninhadas desnecessárias.

## 18. Regras de consistência e anti padrões

Não fazer:

- Criar uma nova cor para cada tela sem necessidade semântica.
- Usar mais de uma ação primária dominante na mesma região.
- Misturar fontes serifadas com a família sans-serif canônica.
- Aumentar raios ou sombras para dar aparência de modernidade.
- Transformar todos os itens em cartões.
- Usar badges como decoração ou como título.
- Misturar ícones de bibliotecas/estilos diferentes sem justificativa.
- Ocultar rótulos essenciais em favor de ícones ambíguos.
- Fazer a tela crescer por causa de cabeçalhos, banners ou espaçamentos redundantes.
- Alterar a ordem canônica da ficha para refletir a ordem visual do carrossel.
- Dividir exercícios conjugados em checks ou posições independentes.
- Criar versões desktop e mobile com hierarquias funcionais divergentes.
- Adicionar dark mode, tipografia externa, bibliotecas visuais ou dependências paralelas sem decisão explícita.

## 19. Aplicação e manutenção do sistema

1. Este documento é a referência visual canônica. Em caso de conflito de estilo, prevalecem seus tokens e padrões.
2. A especificação funcional e os contratos de domínio prevalecem em questões de comportamento, dados e regras de negócio.
3. Antes de criar ou alterar um componente, auditar os componentes, tokens e estilos já existentes e preferir reutilização.
4. Usar os tokens globais existentes em `src/app/globals.css` como ponto de integração e CSS Modules para estilos locais, conforme `AGENTS.md`.
5. Não introduzir Tailwind, outra biblioteca de componentes ou outro sistema de tokens paralelo.
6. Uma exceção visual deve resolver uma necessidade real de produto, ser restrita ao componente/contexto necessário e ser documentada quando afetar o padrão reutilizável.
7. Mudanças neste documento exigem revisão consciente da consistência com telas e componentes já implementados. Não alterar o sistema visual silenciosamente durante uma implementação funcional.

## 20. Relação com os demais documentos

- [Especificação funcional](PRODUCT-SPECIFICATION.md): define o que o produto faz.
- [Modelo de domínio](DOMAIN-MODEL.md): define entidades e responsabilidades.
- [Decisões de domínio](DOMAIN-DECISIONS.md): registra decisões aprovadas.
- [Contratos do Incremento 2](INCREMENT-2-CONTRACTS.md): define contratos conceituais.
- [Roteiro de implementação](IMPLEMENTATION-ROADMAP.md): organiza o trabalho futuro.
- [Fluxo operacional](DEVELOPMENT-WORKFLOW.md): define o processo de desenvolvimento.

Este documento define como a interface deve ser apresentada; não declara que qualquer tela ou componente descrito já esteja implementado.
