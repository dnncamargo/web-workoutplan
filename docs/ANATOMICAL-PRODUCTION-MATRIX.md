# Matriz definitiva de produção visual anatômica

**Projeto:** WorkoutPlan  
**Branch:** \`feat/exercise-primary-classification\`  
**Estado:** especificação documental consolidada; levantamento e seleção de candidatos visuais em andamento por família; nenhum asset está aprovado para incorporação ou implementação.  
**Catálogo de referência:** 45 classificações, conforme \`ANATOMICAL-CLASSIFICATION-CATALOG.md\`.

## 1. Finalidade, escopo e autoridade

Esta matriz transforma as decisões do catálogo em um plano de produção visual. Ela especifica recortes, vistas, camadas, estruturas contextuais, relações de sobreposição e dependências entre assets para as 45 classificações vigentes.

A matriz não é uma nova taxonomia e não altera a identidade das classificações. Uma prancha compartilhada pode conter vários músculos, mas cada classificação continua sendo selecionável e destacável de forma independente, salvo quando a entrada do catálogo representa expressamente um grupo anatômico/funcional.

### 1.1 Como interpretar as decisões

- **Fato anatômico:** localização, componentes, planos e relações descritos pelas referências anatômicas indicadas.
- **Decisão de domínio consolidada:** nomenclatura, composição do catálogo, exclusões, regra de não duplicação e sub-regiões já aprovadas nos documentos do projeto.
- **Proposta de produção:** composição das famílias de assets, recortes, vistas e estados de camada definidos nesta matriz. A clareza final deve ser confirmada em provas visuais antes da implementação.
- **Pendente:** material visual ainda não selecionado, produzido ou licenciado. Uma referência anatômica não equivale a um asset autorizado.

Os identificadores M-01 a M-45 e AS-01 a AS-20 são **provisórios e exclusivos desta documentação**. Não são IDs definitivos do domínio ou do Firestore.

### 1.2 Regras visuais obrigatórias

1. Utilizar ilustração anatômica colorida, com músculos individualizados e limites reconhecíveis.
2. Preferir recortes regionais ampliados a uma única imagem de corpo inteiro.
3. Manter coerência de escala, orientação, cores, espessura de contorno e referências ósseas entre as famílias.
4. Exibir ossos, articulações e tendões em tons discretos, apenas para orientação.
5. Nunca colorir uma estrutura profunda sobre uma camada superficial intacta como se estivesse exposta.
6. Para revelar uma estrutura profunda, usar uma vista própria ou mostrar claramente que a camada superficial foi removida, refletida ou afastada.
7. Quando houver destaque interativo, ele poderá enfatizar uma classificação por vez. Máscaras, vetores e destaque interativo não são requisitos para aprovar uma ilustração; não acumular cores para todas as associações de um exercício.
8. Deltoide e trapézio são as classificações com sub-regiões explicitamente selecionáveis nesta etapa. Selecionar uma porção não seleciona automaticamente as demais.
9. Nas demais entradas, cabeças, porções ou componentes podem ser diferenciados no desenho para explicar a anatomia, mas não se tornam seleções ou classificações adicionais sem decisão própria.
10. A representação de um grupo funcional pode exigir mais de uma vista. Isso não o transforma em várias classificações.
11. Tendões podem aparecer para explicar continuidade e inserções; fáscias, retináculos, ossos e nervos não recebem o destaque de uma classificação muscular.
12. Uma diferença anatômica identificável em atlas não basta, isoladamente, para criar uma entrada no catálogo.
13. Não exigir máscaras, SVGs, segmentação ou vetorização como procedimento padrão. Primeiro avaliar se a própria imagem original identifica suficientemente a musculatura; só propor adaptação ou produção original diante de uma lacuna concreta.


### 1.3 Finalidade de uso e política de licenciamento

**Finalidade aprovada:** as cópias de ilustrações e demais assets anatômicos selecionados para o WorkoutPlan destinam-se exclusivamente ao uso não comercial do projeto. A documentação e a curadoria devem tratar o uso pretendido como não comercial; não se deve presumir autorização para exploração comercial, sublicenciamento ou redistribuição independente dos materiais.

Esta finalidade não dispensa a verificação da licença e das condições aplicáveis a cada arquivo. Para cada asset candidato, registrar a fonte original, autoria quando identificada, licença/termos aplicáveis, atribuição exigida, permissões de adaptação e redistribuição, restrições e evidência da verificação.

Regras de seleção e tratamento:

1. **Não presumir permissão pela disponibilidade:** acesso público, visualização gratuita ou possibilidade de download não significam autorização para copiar ou incorporar.
2. **Respeitar a licença individual:** usar somente assets cuja licença ou autorização permita o uso pretendido no projeto, inclusive a cópia, armazenamento, exibição e eventuais adaptações necessárias.
3. **Não contornar restrições:** se os termos proibirem cópia, incorporação, separação da imagem de seu texto, edição ou uso no aplicativo, não utilizar o asset sem autorização expressa do titular, mesmo que o projeto seja não comercial.
4. **Preservar atribuição e avisos:** manter créditos, avisos de direitos autorais, links e indicação de alterações sempre que exigidos.
5. **Controlar obras derivadas:** verificar se a licença exige compartilhamento pela mesma licença ou impõe outras condições a recortes, composições, recolorações, remoção de fundo ou extração de camadas.
6. **Registrar cada componente:** quando uma composição reunir imagens de fontes diferentes, cada componente deve manter sua própria origem e situação de licença; a licença de uma parte não se estende automaticamente às demais.
7. **Separar referência de incorporação:** uma imagem consultada apenas como referência anatômica não deve ser tratada como asset incorporado. O registro deve deixar essa diferença explícita.

A classificação “uso não comercial” descreve a finalidade aprovada do projeto, mas não substitui uma análise jurídica nem amplia as permissões concedidas pelos titulares. Se houver dúvida razoável sobre a licença ou sobre o enquadramento do uso, manter o asset como **não aprovado/pendente** até obter esclarecimento ou autorização.


### 1.4 Prioridade de fontes para seleção de assets

**Preferência aprovada:** TeachMeAnatomy será a fonte prioritária de consulta anatômica, referência editorial e busca inicial de ilustrações para as famílias visuais do WorkoutPlan. A pesquisa deve começar por seus artigos regionais e individuais, aproveitando sua organização por região, compartimento, vista e profundidade.

Essa prioridade não representa licença geral para copiar ou incorporar imagens. Para cada ilustração do TeachMeAnatomy, aplicar os termos vigentes da página e verificar se o uso pretendido está autorizado. Quando a figura não puder ser incorporada nas condições permitidas, mantê-la como referência e procurar uma fonte complementar licenciada ou solicitar autorização escrita ao titular.

A busca em outras fontes permanece permitida para preencher lacunas específicas — por exemplo, inserção tendínea, vista profunda ou perspectiva ausente — sem descartar uma família inteira por causa de uma lacuna pontual. Fontes complementares não devem substituir a prioridade editorial do TeachMeAnatomy sem justificativa documentada.

**Verificação inicial dos termos do TeachMeAnatomy (30/12/2026):**
- Os [Termos de Uso do site](https://teachmeanatomy.info/terms-and-conditions-use/) permitem imprimir uma cópia e baixar extratos de páginas para referência pessoal, sem uso comercial sem licença; também proíbem alterar o material ou usar ilustrações, vídeos, áudios e fotografias separadamente do texto que os acompanha.
- Os [Termos dos materiais de assinatura Pro](https://teachmeanatomy.info/terms-and-conditions/) concedem licença pessoal, não exclusiva, intransferível e revogável para fins educacionais próprios; as cópias são limitadas às necessidades educacionais do assinante e há restrições expressas a reproduzir, distribuir, publicar, vender, licenciar ou explorar comercialmente os materiais.
- Assim, a finalidade não comercial do WorkoutPlan, isoladamente, não comprova autorização para extrair uma ilustração e incorporá-la como asset isolado do mapa. Até obter autorização compatível ou identificar uma licença específica aplicável, marcar a imagem como **referência — incorporação não autorizada/pendente**.

### 1.5 Levantamento inicial — AS-04 / M-16 Subescapular

**TeachMeAnatomy — fonte prioritária**
- [Subscapularis — Attachments, Actions & 3D Model](https://teachmeanatomy.info/encyclopaedia/s/subscapularis/): confirma a origem na fossa subescapular da face anterior da escápula, a inserção no tubérculo menor do úmero e a rotação medial do braço. A figura principal é apresentada como visão dos músculos do manguito rotador; a biblioteca de dissecção anterior está identificada como recurso Pro.
- [Scapula — Surfaces, Fractures & 3D Model](https://teachmeanatomy.info/upper-limb/bones/scapula/): descreve a face costal como a superfície anterior voltada para a caixa torácica, identifica a fossa subescapular e relaciona essa fossa à origem do músculo. A figura da face costal serve como referência óssea; não substitui a representação do ventre muscular.
- [Intrinsic Muscles of the Shoulder](https://teachmeanatomy.info/upper-limb/muscles/shoulder/intrinsic/): confirma o contexto do subescapular como músculo individual do manguito rotador e diferencia sua origem/inserção das estruturas posteriores.

**Situação visual e de direitos:** a cobertura anatômica textual está confirmada. A página individual indica uma figura geral do manguito rotador e uma imagem de dissecção anterior em área Pro; ainda não foi validado que exista, no acesso público, um asset 2D colorido independente que satisfaça o recorte do M-16. Os termos gerais do site não autorizam separar uma ilustração do texto que a acompanha. As imagens do TeachMeAnatomy permanecem referências prioritárias, mas não estão aprovadas para incorporação no mapa.

**Decisão consolidada — caso encerrado (30/12/2026):**
- **Braus 1921, prancha 167:** referência visual principal e candidata aprovada para representar o ventre do subescapular. A ilustração permite reconhecer o músculo, o processo coracoide e o contexto umeral.
- **Limite da representação:** a prancha mostra uma vista oblíqua anterior/medial e não constitui exposição anatômica completa da fossa subescapular. Isso permanece explícito e não impede seu uso informativo para identificar o ventre.
- **Gerrish 1902, figura 302:** referência técnica complementar para compreender as áreas de origem e inserção; não substitui Braus.
- **Alilet et al. (2016):** referência científica complementar para continuidade ventre–tendão, estruturas vizinhas e variações anatômicas da inserção.
- **TeachMeAnatomy:** fonte prioritária de consulta anatômica e referência editorial; suas ilustrações não são incorporadas sem autorização específica.
- **Máscaras SVG, vetorização, polígonos e destaque interativo:** descartados como requisitos do M-16. A identificação fornecida pela própria ilustração é suficiente para esta finalidade.
- A versão documental final do caso é a prova sem SVG, baseada na imagem original de Braus. As versões HTML anteriores que continham máscaras e os SVGs experimentais não são entregáveis ativos nem são referenciados por esta documentação.

Nenhum arquivo de imagem foi alterado, e nenhum asset foi implementado no aplicativo. Não houve criação de IDs definitivos, polígonos de produção, migrações ou alterações de catálogo/dados.


### 1.6 Levantamento visual — AS-05 / M-02 Serrátil anterior

**Escopo:** uma vista lateral/anterolateral ampliada da parede torácica, com costelas e escápula como referências. A ilustração deve permitir reconhecer o ventre em leque e suas digitizações costais, sem confundi-las com as fibras do peitoral maior, peitoral menor, oblíquo externo, latíssimo ou intercostais.

**TeachMeAnatomy — referência prioritária**
- [Serratus Anterior — Attachments, Actions & 3D Model](https://teachmeanatomy.info/encyclopaedia/s/serratus-anterior/): identifica as digitizações da face lateral das costelas e a inserção na face costal da margem medial da escápula; descreve protração e rotação escapular.
- A ilustração [Deep Chest Muscles — Serratus Anterior and Pectoralis Minor](https://teachmeanatomy.info/wp-content/uploads/Deep-Chest-Muscles-Serratus-Anterior-and-Pectoralis-Minor.jpg) é uma referência editorial 2D especialmente útil: serrátil e peitoral menor recebem cores distintas e aparecem com costelas/escápula como contexto.
- **Situação de direitos:** os termos do site autorizam cópia para referência pessoal, mas restringem alteração e uso de ilustrações separadas do texto associado. Manter como referência anatômica/estética; não incorporar sem autorização específica compatível.

**Candidato principal — Bourgery & Jacob, tomo II, prancha 66**
- **Obra:** *Traité complet de l’anatomie de l’homme*, tomo II, pranchas 66–67; prancha 66 intitulada **“Troisième couche — Grand dentelé, transverse abdominal, intercostaux externes”**.
- **Autoria da ilustração:** a prancha é assinada “Dessiné d’après nature par N. H. Jacob”; autoria artística atribuída a Nicolas Henri Jacob (1781/1782–1871).
- **Edição digital consultada:** o PDF do Wikimedia Commons identifica a edição como 1866/1867. O catálogo da University of Toronto cataloga a mesma referência como “Tome 2, Pl. 66”, dentro da obra publicada entre 1831–1854, e descreve uma vista lateral do tórax com os peitorais removidos para expor o serrátil anterior e os intercostais. A diferença entre os metadados editoriais deve permanecer documentada; não confundir a data da obra original com a data da edição digitalizada.
- **Dimensão catalográfica e cópias PDF (31/12/2026):** o registro da University of Toronto informa 36 × 26 cm como dimensão física catalográfica, não resolução digital. A cópia PDF hospedada no Wikimedia Commons tem 527 páginas e **56,11 MB**. O arquivo BIUSante_02083x02.pdf listado no Internet Archive também tem 527 páginas, mas aparece com **48,7 MB**. São duas cópias hospedadas em serviços distintos; não foi feita comparação binária, portanto não se afirma que sejam idênticas.
- **Descrição anatômica da legenda:** a prancha identifica o grande dentelé como músculo amplo e registra o ventre descendo até a nona costela, as digitizações superiores, a fixação aponeurótica à escápula e a inserção escapular das digitizações radiadas. A composição inclui também o transverso do abdome e os intercostais externos, que precisam ser lidos como estruturas distintas.
- **Adequação:** é uma ilustração histórica 2D colorida em vista lateral/oblíqua, com digitizações do serrátil visíveis e costelas/escápula como referências. Corresponde de perto ao recorte solicitado pela AS-05. Não representa, porém, a superfície intacta com os peitorais sobrepostos, nem pretende expor uma única camada isolada de toda a parede torácica.
- **Direitos:** a página do arquivo no Commons identifica o volume como domínio público/Public Domain Mark e registra também licença aberta Etalab. O art. 41 da Lei 9.610/1998 estabelece prazo patrimonial de 70 anos a partir de 1º de janeiro seguinte ao falecimento; para a prancha individual assinada por Jacob, falecido em 1871, esse prazo geral já se encerrou no Brasil. O volume também nomeia Claude Bernard (falecido em 1878) e outros colaboradores; mesmo considerando, por cautela, a regra do art. 42 para uma obra em coautoria indivisível e a data de 1878, o prazo de 70 anos teria terminado em 1949. Esta análise se refere à obra histórica e não substitui a conferência de eventuais direitos autônomos sobre uma reprodução digital ou contribuições editoriais posteriores. A University of Toronto informa que pedidos de reprodução da sua própria reprodução digital devem ser dirigidos à biblioteca; essa condição institucional não deve ser confundida automaticamente com a situação do scan do Commons.
- **Prévia consultada:** a reprodução exibida na página [Ultra Sono — Serratus Anterior Block](https://ultra-sono.com/blocks-serratus-anterior) identifica a ilustração como Pl. 66 de N. H. Jacob. A página aponta para CC BY-NC 4.0; essa licença deve ser observada para reutilizar a reprodução hospedada pelo site. Para eventual asset do projeto, preferir o scan histórico identificado no Commons e registrar o arquivo exato usado. A inscrição do litógrafo aparece transcrita como “Besnard” na página do Ultra Sono, enquanto o catálogo da University of Toronto registra “Benard”; o nome do impressor/litógrafo não está resolvido e não deve ser normalizado por suposição.

**Candidatos complementares**
- [Anatomography — Serratus anterior muscles lateral](https://commons.wikimedia.org/wiki/File:Serratus_anterior_muscles_lateral.png): Anatomography/BodyParts3D, 900 × 900 px, PNG, licença CC BY-SA 2.1 Japan. Mostra o músculo inteiro em vermelho, suas digitizações e a relação com costelas/escápula. É útil para conferir orientação espacial, mas a aparência é de renderização 3D e a escápula é semitransparente; não é a opção editorial preferida.
- [Anatomist90 — Serratus anterior muscle](https://commons.wikimedia.org/wiki/File:Serratus_anterior_muscle.jpg): fotografia de dissecção, 960 × 720 px, JPEG, autoria Anatomist90 (2011), licença CC BY-SA 3.0. Útil para conferência anatômica real, mas inclui anotações e estruturas vizinhas e não mantém a linguagem de ilustração 2D do mapa.
- [Anatomist90 — Serratus anterior muscle 2](https://commons.wikimedia.org/wiki/File:Serratus_anterior_muscle_2.jpg): 960 × 720 px, JPEG, mesma autoria/licença. É semelhante à primeira fotografia e não acrescenta uma vista independente.
- [Serratus anterior.png](https://commons.wikimedia.org/wiki/File:Serratus_anterior.png): diagrama esquemático frontal de 510 × 510 px; registro com GFDL 1.2 ou posterior e CC BY-SA 3.0. A pequena resolução e a representação parcial das digitizações tornam-no inadequado como asset principal.

**Avaliação em relação à matriz**
1. **Ventre e digitizações:** Jacob Pl. 66 permite reconhecer a forma ampla em leque e as extensões costais. É a solução mais forte encontrada nesta rodada.
2. **Costelas/intercostais:** aparecem explicitamente como referências e camada adjacente na legenda da prancha.
3. **Escápula/inserção medial:** a escápula e a fixação aponeurótica/escapular são indicadas; não se trata de uma vista isolada da face costal da escápula.
4. **Relação com os peitorais:** como a prancha mostra a terceira camada com os peitorais removidos, TeachMeAnatomy é a referência complementar mais clara para compreender a relação com o peitoral menor.
5. **Confusão com músculos inferiores/laterais:** o transverso do abdome e outras estruturas também aparecem na mesma prancha; usar legenda e vista regional para não confundir o M-02 com músculos adjacentes.

**Recomendação provisória:** manter **Bourgery & Jacob, tomo II, Pl. 66** como candidato principal de AS-05/M-02 para avaliação humana ampliada. TeachMeAnatomy permanece a referência editorial prioritária, sem incorporação das suas imagens; Anatomography e Anatomist90 são complementos independentes de conferência. A própria prancha de Jacob aparenta ser suficiente para identificar o serrátil anterior sem máscara ou destaque vetorial. Não há, nesta rodada, lacuna demonstrada que justifique produção original.

**Inspeção visual consolidada — BookReader / Ultra Sono (31/12/2026):**

- **Localização efetiva no BookReader:** a navegação visual foi feita no item [BIUSante_02083x02](https://archive.org/details/BIUSante_02083x02). A folha n80 foi testada e descartada: ela mostra a página textual impressa 66 (“Section quatrième”), não a prancha. A folha n180 mostra a folha de legenda, com “Tome II. Planches 66 et 67”, “Planche 66 — Troisième couche” e “Grand dentelé, transverse abdominal, intercostaux externes”. A folha imediatamente seguinte, **n181**, foi aberta e conferida visualmente: a imagem traz a marca **“Pl. 66”** no canto superior direito e corresponde à prancha anatômica ilustrada. Assim, o índice LEAF correto foi obtido pela navegação efetiva e inspeção da imagem, não por conversão da página 181 do PDF.
- **Reprodução exata inspecionada:** [BookReader — folha n181](https://archive.org/details/BIUSante_02083x02/page/n181) e [JPEG derivado n181_large.jpg](https://archive.org/download/BIUSante_02083x02/page/n181_large.jpg). O JPEG baixado foi medido em **1.804 × 2.472 px**. Trata-se de uma imagem derivada do BookReader, não do JP2 original.
- **Versão JPEG em escala integral do BookReader:** a chamada de imagem do BookReader para o membro JP2 BIUSante_02083x02_jp2/BIUSante_02083x02_0181.jp2, com scale=1, retornou outro JPEG medido em **3.607 × 4.943 px**. O manifesto BookReaderJSIA para leafNum 181 informa o mesmo membro JP2, dimensões de **3.607 × 4.943 px** e **300 ppi**. O nome do membro JP2 está, portanto, identificado pelo próprio manifesto. **O arquivo JP2 binário não foi baixado nem inspecionado diretamente**; as dimensões atribuídas ao JP2 são metadados do BookReader, enquanto os dois tamanhos JPEG acima foram medidos nos respectivos arquivos derivados. Não declarar inspeção nativa do JP2.
- **Comparação com Ultra Sono:** a imagem servida pelo endereço [Ultra Sono — reprodução da Pl. 66](https://images.squarespace-cdn.com/content/v1/6298fd0adc52d760ccf65305/38ca1867-858f-45c1-bd91-48a3544b3fc8/serratus.jpg?format=2500w) foi baixada e medida em **2.500 × 3.131 px**. A comparação visual lado a lado confirma a mesma composição e a mesma prancha. A cópia Ultra Sono apresenta vermelho mais saturado/forte, contraste mais alto e enquadramento aparente mais fechado. Não foi feita comparação pixel a pixel; por isso, não atribuir essas diferenças a retoque específico nem afirmar ausência absoluta de alterações ou perda de detalhe.
- **Leitura anatômica para M-02:** a prancha completa mostra escápula, costelas, ventre em leque e digitizações costais do serrátil anterior. Abaixo da margem costal, a mesma composição também mostra musculatura abdominal, identificada na legenda como transverso do abdome; essa estrutura não integra M-02. As digitizações inferiores do serrátil permanecem reconhecíveis na parede torácica e podem ser preservadas em um enquadramento regional que termine na margem costal inferior, depois da última digitização, sem avançar para o campo abdominal. O limite deve ser revisto no recorte final para não cortar a última digitização.
- **Decisão visual:** **prancha completa aprovada como candidata visual principal**. **Recorte regional aprovado como enquadramento secundário recomendado**, condicionado a incluir todas as digitizações costais inferiores e excluir o transverso abdominal e demais estruturas inferiores. A aprovação é editorial/visual; não significa que um novo arquivo recortado tenha sido produzido, nem substitui a prancha integral como fonte de conferência.
- **Licença e proveniência da cópia candidata — Internet Archive / BIU Santé:** a ficha do [Internet Archive — BIUSante_02083x02](https://archive.org/details/BIUSante_02083x02) identifica a **Bibliothèque interuniversitaire de santé (Paris)** como instituição colaboradora e declara os direitos como **Licence ouverte / Open Licence Etalab**. A [Licence Ouverte 2.0 oficial](https://www.data.gouv.fr/pages/legal/licences/etalab-2-0) permite reproduzir, copiar, adaptar, modificar, extrair, transformar, redistribuir e incluir a informação em produto ou aplicação, para uso comercial ou não, de forma mundial e por prazo ilimitado. As condições centrais são atribuir a fonte (ao menos o nome do concedente) e a data da última atualização da informação, não induzir terceiros a erro sobre conteúdo, fonte ou data e não sugerir reconhecimento/endosso institucional. A ficha IA expõe `Medica-metadata-version: 2017-05-13` e `Addeddate: 2017-12-14` (também informa que o item foi enviado pela BIU Santé em 14/12/2017). Registrar ambas no crédito para distinguir a versão dos metadados de Medica da data de incorporação do item ao Internet Archive; não tratar a data editorial 1866/1867 como data de atualização digital.
- **Arquivo visual candidato:** a imagem efetivamente inspecionada foi a folha BookReader `n181`, derivada do membro `BIUSante_02083x02_jp2/BIUSante_02083x02_0181.jp2`. Para recuperação em escala integral, o BookReader respondeu como JPEG (3.607 × 4.943 px) a [esta chamada de imagem com scale=1](https://ia801502.us.archive.org/BookReader/BookReaderImages.php?zip=%2F0%2Fitems%2FBIUSante_02083x02%2FBIUSante_02083x02_jp2.zip%26file%3DBIUSante_02083x02_jp2%2FBIUSante_02083x02_0181.jp2%26id%3DBIUSante_02083x02%26scale%3D1%26rotate%3D0). Essa URL é uma transformação JPEG gerada pelo BookReader a partir do membro JP2; não é o arquivo JP2. O binário JP2 não foi baixado nem examinado. Se este JPEG for selecionado como arquivo de produção, registrar explicitamente que é uma derivação BookReader, não uma cópia binária do JP2.
- **Crédito preliminar recomendado:** “N. H. Jacob, *Traité complet de l’anatomie de l’homme*, tomo II, Pl. 66 (edição 1866/1867). Digitalização disponibilizada pela Bibliothèque interuniversitaire de santé (Paris), Internet Archive, item BIUSante_02083x02, folha BookReader n181; metadados Medica versão 13/05/2017; item adicionado ao Internet Archive em 14/12/2017. Reprodução derivada do membro JP2 0181.jp2 por BookReader (JPEG, 3.607 × 4.943 px). Licence Ouverte / Open Licence Etalab 2.0. Fonte: https://archive.org/details/BIUSante_02083x02”. Se houver recorte, acrescentar “enquadramento regional/recorte realizado a partir da reprodução BookReader”, sem sugerir aprovação ou endosso da instituição.
- **Public Domain Mark do Commons:** a página do [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Traité_complet_de_l'anatomie_de_l'homme,_par_les_Drs_Bourgery_et_Claude_Bernard_et_le_professeur-dessinateur-anatomiste_N.H._Jacob,_avec_le_concours_de_Ludovic_Hirschfeld._Tome_deuxième._(IA_BIUSante_02083x02).pdf) identifica a cópia PDF de **56,11 MB** com Public Domain Mark e também liga a Licence Ouverte / Open Licence Etalab. A Public Domain Mark é uma marcação de que a obra foi identificada como livre de restrições autorais conhecidas, não uma licença de uso própria; a Creative Commons ressalva possíveis diferenças jurisdicionais e direitos morais. O registro IA lista separadamente seu PDF de **48,7 MB** e o pacote JP2 de **416,9 MB**. Não foi feita comparação binária entre os PDFs, e nenhum deles deve ser descrito como idêntico ao outro sem essa verificação.
- **Outras reproduções mantidas separadas:** a reprodução hospedada pela [Ultra Sono](https://ultra-sono.com/blocks-serratus-anterior) tem sua própria indicação de licença/termos, incluindo CC BY-NC 4.0 e restrição de uso para lucro; isso não altera automaticamente a licença da cópia BIU Santé/Internet Archive nem a do PDF no Commons. A [University of Toronto](https://collections.library.utoronto.ca/view/anatomia:RBAI077_0067) é uma terceira referência/digitalização institucional; seu visualizador e eventuais permissões de reprodução devem ser tratados separadamente. TeachMeAnatomy permanece a referência editorial prioritária e não tem ilustrações incorporadas.
- **Situação da aprovação:** a licença declarada pela BIU Santé para o item do Internet Archive é compatível, em princípio, com a reprodução e incorporação de sua informação em aplicativo, desde que o crédito e as demais condições da Licence Ouverte 2.0 sejam cumpridos. A data da última atualização da imagem digital, distinta das datas de versão dos metadados/ingestão disponíveis, não está especificada separadamente na ficha. Portanto, o crédito preliminar documenta os dois marcos de data disponíveis, mas a aprovação final do asset permanece pendente de aceite explícito e da definição do arquivo-fonte definitivo.
- **Estado de incorporação:** o candidato visual foi aprovado, mas **o asset permanece pendente de aprovação para incorporação**. A aprovação visual não dispensa a seleção do arquivo-fonte exato e a validação das condições de uso aplicáveis à cópia que vier a ser utilizada.

**Registro técnico anterior atualizado:** a listagem do Internet Archive também confirma BIUSante_02083x02_jp2.zip (**416,9 MB**), BIUSante_02083x02_page_numbers.json (**87,1 KB**) e BIUSante_02083x02_scandata.xml (**170,0 KB**). A navegação do BookReader permitiu identificar o leaf e o membro JP2 da prancha sem baixar o ZIP completo. A extração direta do JP2 não foi concluída nem é necessária para a decisão visual desta etapa; a limitação deve permanecer explícita quando se falar de resolução nativa.

**Entregável de conferência:** a comparação foi realizada diretamente com as reproduções públicas indicadas acima. A prova HTML anterior que só apresentava a página PDF e a janela CSS da Ultra Sono deve ser considerada superada por esta inspeção direta do BookReader; ela não representa uma comparação de arquivos-fonte.

**Resultado consolidado AS-05/M-02:** Bourgery & Jacob, tomo II, Pl. 66 permanece recomendada. A prancha integral é a candidata visual principal aprovada; o recorte regional é aprovado como enquadramento secundário condicionado à preservação da última digitização e exclusão da musculatura abdominal. Os JPEGs derivados têm dimensões efetivamente medidas; o JP2 e sua dimensão são identificados no manifesto BookReader, mas seu arquivo binário não foi inspecionado diretamente. O asset continua pendente de aprovação para incorporação. Nenhuma imagem original foi produzida, nenhum SVG/máscara/vetor foi criado e não houve alteração do aplicativo, IDs, catálogo ou dados.
## 2. Arquitetura mínima de assets regionais

A proposta é organizar a produção em **20 famílias regionais compartilháveis**, compostas por **44 configurações de vista/camada**. Uma configuração não precisa corresponder a um arquivo raster independente: preferir arquivo-fonte organizado em grupos de camadas e pranchetas, permitindo exportações consistentes. As quantidades são uma estimativa de produção, não uma decisão sobre formato final de armazenamento.

| Família | Recorte/base e vistas necessárias | Classificações atendidas |
|---|---|---|
| **AS-01 — Tórax anterior e ombro anterior/lateral** | 1 configuração. Vista anterior ampliada, com opção oblíqua para distinguir o contorno do ombro e a região clavicular. | Peitoral maior; porções anterior e média/lateral do deltoide. |
| **AS-02 — Dorso superior e ombro posterior superficial** | 2 configurações. Vista posterior e posterior-oblíqua/lateral da cintura escapular e axila. | Deltoide posterior; trapézio; latíssimo do dorso. |
| **AS-03 — Escápula posterior profunda e axila posterior** | 2 configurações distintas: região interescapular profunda após afastar o trapézio; região escapular/axilar profunda após afastar deltoide e latíssimo quando necessário. | Romboides; supraespinal; infraespinal; redondo menor; redondo maior. |
| **AS-04 — Escápula anterior profunda** | 1 configuração. Vista da face costal da escápula, com orientação/rotação que exponha corretamente a superfície subescapular. | Subescapular. |
| **AS-05 — Parede torácica lateral** | 1 configuração. Vista lateral/anterolateral ampliada, com costelas e escápula como referências. | Serrátil anterior. |
| **AS-06 — Coluna posterior e região paravertebral** | 2 configurações: plano dos eretores após afastar músculos extrínsecos superficiais; plano profundo contextual para demonstrar que os multífidos ficam abaixo e fora da classificação. | Músculos eretores da espinha. |
| **AS-07 — Parede abdominal anterolateral** | 4 configurações progressivas: vista anterior do reto; camada lateral superficial; camada lateral intermediária; camada lateral profunda. | Reto abdominal; oblíquo externo do abdome; oblíquo interno do abdome; transverso do abdome. |
| **AS-08 — Parede abdominal posterior e flexores profundos do quadril** | 2 configurações: vista posterior/lateral profunda da parede abdominal; vista anterior profunda do quadril mostrando a continuidade psoas maior–ilíaco. | Quadrado lombar; Iliopsoas. |
| **AS-09 — Braço anterior** | 2 configurações: plano superficial do braço; plano profundo com bíceps afastado/refletido. | Bíceps braquial; músculo braquial. |
| **AS-10 — Braço posterior** | 2 configurações: cabeças superficiais do tríceps; plano profundo para a cabeça medial. | Tríceps braquial. |
| **AS-11 — Antebraço anterior** | 3 configurações: camada superficial; camada intermediária; camada profunda distal. | Flexores do punho e dos dedos; pronadores do antebraço. |
| **AS-12 — Antebraço posterior e lateral** | 3 configurações: extensores superficiais/lateral proximal; extensores profundos; plano profundo proximal radial. | Extensores do punho e dos dedos; braquiorradial; Supinador. |
| **AS-13 — Região glútea e rotadores profundos** | 5 configurações: glúteo máximo superficial; glúteo médio intermediário; glúteo mínimo profundo; vista posterior profunda dos rotadores; vista complementar anterior/medial profunda para o obturador externo. | Glúteo máximo; glúteo médio; glúteo mínimo; Rotadores laterais profundos do quadril. |
| **AS-14 — Quadril anterolateral superficial** | 1 configuração. Vista lateral/anterolateral do quadril e coxa proximal. | Tensor da fáscia lata. |
| **AS-15 — Coxa medial e grupo adutor** | 2 configurações: plano superficial anterior-medial; plano profundo com os músculos encobertos expostos. | Adutores do quadril. |
| **AS-16 — Coxa anterior** | 2 configurações: quadríceps superficial; plano profundo após afastar o reto femoral. | Reto femoral; vasto lateral; vasto medial; vasto intermédio. |
| **AS-17 — Coxa posterior** | 2 configurações: plano posterior superficial; plano posterior profundo para músculos encobertos. | Bíceps femoral; semitendíneo; semimembranáceo. |
| **AS-18 — Perna posterior e tornozelo medial** | 3 configurações: panturrilha superficial; plano do sóleo; plano posterior profundo com recorte medial do tornozelo. | Gastrocnêmio; sóleo; tibial posterior. |
| **AS-19 — Perna anterior/lateral e continuidade tendínea** | 3 configurações: compartimento anterior; compartimento lateral; recorte de tornozelo/pé para trajetos tendíneos, incluindo a passagem plantar do fibular longo. | Dorsiflexores do tornozelo; fibulares. |
| **AS-20 — Pescoço anterolateral** | 1 configuração. Vista anterolateral superficial, bilateral ou unilateral, com as duas cabeças do músculo identificáveis. | Esternocleidomastoideo. |

**Total proposto:** 20 famílias regionais e 44 configurações de vista/camada. O compartilhamento é de base visual e não funde as classificações.

## 3. Matriz detalhada por classificação

### 3.1 Ombro, cintura escapular e tórax superior

Fontes principais: [S01], [S02], [S03] e [S04].

| ID provisório | Classificação | Recorte e vista principal/complementar | Camada e componentes | Exposição, referências, sobreposição e contexto | Asset, sub-regiões e estado |
|---|---|---|---|---|---|
| M-01 | **Peitoral maior** | Tórax anterior ampliado; vista anterior. Oblíqua para a transição com o deltoide e a parede axilar. | Superficial. Porções clavicular e esternocostal; não impor uma terceira entrada abdominal. | Clavícula, esterno, cartilagens costais e úmero como referências. O peitoral menor fica profundo e só aparece em vista adicional; não o pintar sobre o peitoral maior intacto. Distinguir a margem lateral do deltoide. | AS-01. Porções clavicular/esternocostal visíveis como sub-regiões; seleção independente não é requisito desta etapa. Contexto: peitoral menor. Plano definido; asset e licença pendentes. |
| M-02 | **Serrátil anterior** | Parede torácica lateral, vista lateral/anterolateral. Incluir a relação com a borda medial da escápula em uma vista oblíqua complementar. | Superficial na parede lateral, com porções profundas à escápula. Componentes: digitizações costais contínuas do mesmo músculo. | Costelas, borda medial e ângulo inferior da escápula. A porção coberta pela escápula não deve parecer superficial. Separar das fibras do oblíquo externo, do peitoral maior e do latíssimo. | AS-05. Uma classificação individual, não uma categoria de “serráteis”. Contexto: intercostais e peitoral menor sem destaque. Bourgery & Jacob, tomo II, Pl. 66: candidata visual aprovada; recorte regional aprovado como enquadramento secundário condicionado à preservação das últimas digitizações e à exclusão da musculatura abdominal. **Asset não aprovado para incorporação; licença e arquivo-fonte final ainda sujeitos à validação.** |
| M-07 | **Latíssimo do dorso** | Dorso posterior ampliado, com vista posterior e posterior-oblíqua para a margem axilar. | Superficial. Ventre amplo do dorso até a inserção umeral. | Crista ilíaca, fáscia toracolombar, costelas inferiores, ângulo inferior da escápula e úmero como referências. O redondo maior é separado e pode ficar parcialmente encoberto pelo latíssimo; afastar a camada para expô-lo. | AS-02. Destaque independente; não incluir redondo maior na mesma máscara. Contexto: trapézio, deltoide posterior e redondo maior. Asset/licença pendentes. |
| M-08 | **Trapézio** | Nuca, cintura escapular e dorso superior; vista posterior, com ampliação cervical e escapular. | Superficial. Porções superior, média e inferior do mesmo músculo. | Occipital, ligamento nucal, processos espinhosos, clavícula, acrômio e espinha da escápula. O trapézio cobre os romboides; para estes, usar AS-03 após afastamento explícito. | AS-02. **Três sub-regiões selecionáveis independentemente**: superior, média e inferior. Selecionar uma não destaca as outras. Contexto: romboides e levantador da escápula. Asset/licença pendentes. |
| M-09 | **Romboides** | Região interescapular posterior; vista posterior profunda. | Profunda ao trapézio. Romboide maior e romboide menor, individualizáveis no desenho, mas mantidos em uma classificação coletiva. | Afastar/remover o trapézio. Borda medial da escápula, espinha da escápula e processos espinhosos torácicos como referências. Diferenciar maior e menor pela posição, sem criar duas seleções de catálogo. | AS-03, configuração interescapular. Uma seleção de grupo destaca os dois componentes. Contexto: levantador da escápula e multífidos não entram no destaque. Asset/licença pendentes. |
| M-11 | **Redondo maior** | Região posterior da axila e margem inferior da escápula; vista posterior-oblíqua/lateral. | Intermediária/profunda na região axilar posterior. Músculo individual. | Afastar deltoide posterior e, conforme a vista, latíssimo e cabeça longa do tríceps. Identificar margem inferior da escápula, úmero, redondo menor e intervalo entre os dois redondos. Não unir ao latíssimo nem ao manguito rotador. | AS-03, configuração axilar. Destaque próprio, separado do redondo menor. Contexto: cabeça longa do tríceps e latíssimo. Asset/licença pendentes. |
| M-12 | **Músculo deltoide** | Ombro ampliado; vistas anterior, lateral e posterior, podendo compartilhar a base do tronco superior. | Superficial. Porções anterior, média/lateral e posterior. | Clavícula, acrômio, espinha da escápula, cabeça do úmero e tuberosidade deltoidea. O músculo recobre parte do manguito rotador; uma vista profunda deve afastá-lo, nunca colorir músculos profundos por cima dele. | AS-01 e AS-02. **Três sub-regiões selecionáveis independentemente**. A seleção de uma porção não destaca as outras. Contexto: manguito rotador. Asset/licença pendentes. |
| M-13 | **Supraespinal** | Fossa supraespinal; vista posterior profunda do ombro. | Profunda ao trapézio e parcialmente coberta pelo deltoide. Músculo individual. | Expor com afastamento das camadas superficiais. Espinha da escápula, fossa supraespinal, acrômio, cabeça umeral e arco coracoacromial como contexto. O tendão segue sob o arco; não confundir com o infraespinal. | AS-03, vista posterior escapular profunda. Destaque individual. Não selecionar os demais músculos do manguito automaticamente. Asset/licença pendentes. |
| M-14 | **Infraespinal** | Fossa infraespinal; vista posterior profunda. | Profunda. Músculo individual, abaixo da espinha da escápula. | Afastar deltoide posterior/trapézio quando encobrirem a área. Espinha e borda lateral da escápula e tubérculo maior do úmero como referências. Separar do redondo menor pela margem inferior e pelo trajeto. | AS-03, vista posterior escapular profunda. Destaque independente. Contexto: redondo menor e redondo maior em planos/posições diferentes. Asset/licença pendentes. |
| M-15 | **Redondo menor** | Região posterior-lateral da escápula; vista posterior profunda e oblíqua axilar. | Profunda. Músculo individual, entre infraespinal e redondo maior. | Afastar deltoide posterior quando necessário. Borda lateral da escápula e úmero como referências. A proximidade dos tendões não autoriza juntar redondo menor e maior; o primeiro integra o manguito rotador e o segundo permanece separado. | AS-03, vista axilar/posterior profunda. Destaque individual. Contexto: infraespinal e redondo maior. Asset/licença pendentes. |
| M-16 | **Subescapular** | Face costal/anterior da escápula; vista anterior profunda da escápula, com orientação que exponha sua superfície. | Profunda, ocupando a fossa subescapular. Músculo individual. | Exige recorte próprio: apresentar a escápula rodada/afastada ou a face costal exposta. Não representar o subescapular como se estivesse sobre a face posterior intacta. Referências: fossa subescapular, bordas da escápula, processo coracoide e úmero. | AS-04. Não compartilhar a vista posterior dos outros três músculos do manguito. Destaque individual; contexto: peitoral menor e estruturas anteriores sem seleção. Fonte prioritária de referência: TeachMeAnatomy; incorporação da imagem pendente de autorização compatível. Complemento CC BY-SA 4.0 para avaliar a inserção: Doctor Jana/Wikimedia Commons. Nenhum asset aprovado. |

### 3.2 Costas, abdômen e tronco profundo

Fontes principais: [S04], [S05], [S06] e [S07].

| ID provisório | Classificação | Recorte e vista principal/complementar | Camada e componentes | Exposição, referências, sobreposição e contexto | Asset, sub-regiões e estado |
|---|---|---|---|---|---|
| M-03 | **Reto abdominal** | Parede abdominal anterior; vista frontal ampliada. | Superficial, dentro da bainha do reto. Dois ventres musculares paralelos; interseções tendíneas são detalhes, não músculos separados. | Linha alba, sínfise/crista púbica, cartilagens costais e processo xifoide. Mostrar as interseções tendíneas sem colori-las como unidades musculares independentes. | AS-07, vista anterior. Uma classificação; sem sub-regiões selecionáveis nesta etapa. Contexto: oblíquos e bainha/aponeuroses. Asset/licença pendentes. |
| M-04 | **Oblíquo externo do abdome** | Parede anterolateral; vista oblíqua/lateral superficial. | Camada muscular lateral mais superficial. Fibras orientadas inferomedialmente. | Para a camada seguinte, afastar o oblíquo externo. Crista ilíaca, margens costais e linha alba como referências. Não confundir sua aponeurose com ventre muscular. | AS-07, primeiro plano lateral. Destaque individual. Contexto: reto abdominal e aponeurose. Asset/licença pendentes. |
| M-05 | **Oblíquo interno do abdome** | Parede anterolateral; vista lateral/oblíqua intermediária. | Camada intermediária, profunda ao oblíquo externo e superficial ao transverso. Fibras com orientação distinta. | Remover/afastar explicitamente o oblíquo externo. Costelas inferiores, crista ilíaca e bainha do reto como referências. Não mostrar a camada como exposta na vista superficial intacta. | AS-07, segundo plano lateral. Destaque individual; aponeurose apenas contextual. Asset/licença pendentes. |
| M-06 | **Transverso do abdome** | Parede abdominal lateral; vista lateral/oblíqua profunda. | Camada mais profunda dos músculos planos laterais; fibras predominantemente transversais. | Exige afastar oblíquo externo e interno. Mostrar referências costais, crista ilíaca, linha semilunar e bainha do reto, sem simular transparência enganosa. | AS-07, terceiro plano lateral. Destaque individual. Contexto: fáscias e aponeuroses sem destaque muscular. Asset/licença pendentes. |
| M-10 | **Músculos eretores da espinha** | Coluna posterior, vista posterior ampliada e oblíqua para diferenciar as colunas. | Plano intermediário/intrínseco posterior, profundo aos músculos extrínsecos superficiais e superficial aos multífidos. Componentes: iliocostal, longuíssimo e espinal. | Afastar trapézio/latíssimo e demais planos superficiais quando encobrirem a região. Processos espinhosos, processos transversos, costelas, sacro e crista ilíaca como referências. Multífidos não integram a classificação. | AS-06. As três colunas podem ser diferenciadas como componentes visuais, sem seleções adicionais. Contexto profundo: multífidos, não coloridos junto com os eretores. Asset/licença pendentes. |
| M-29 | **Iliopsoas** | Vista anterior profunda do quadril, com extensão para parede abdominal posterior; recorte complementar posterior/lateral da coluna lombar. | Grupo formado por psoas maior e ilíaco, músculos distintos que convergem funcionalmente/tendineamente. | Expor o psoas maior em relação às vértebras lombares e o ilíaco na fossa ilíaca. Mostrar a continuidade até o trocânter menor. Não incluir psoas menor, reto femoral ou tensor da fáscia lata no destaque. | AS-08, duas vistas complementares. Uma seleção destaca psoas maior e ilíaco como o grupo cadastrado. Contexto: quadrado lombar e reto femoral. Asset/licença pendentes. |
| M-41 | **Quadrado lombar** | Parede posterior do abdome, vista posterior e lateral profunda. | Plano profundo posterior/lateral, separado dos eretores da espinha. Músculo individual bilateral. | Afastar estruturas superficiais da parede posterior. Referências: crista ilíaca, 12ª costela e processos transversos lombares. Mostrar sua posição lateral ao psoas maior e anterior/lateral à massa paravertebral; não incorporá-lo aos eretores. | AS-08, vista posterior/lateral. Destaque individual. Contexto: psoas maior, eretores e fáscia toracolombar sem seleção. Asset/licença pendentes. |

### 3.3 Braço e antebraço

Fontes principais: [S08] e [S09].

| ID provisório | Classificação | Recorte e vista principal/complementar | Camada e componentes | Exposição, referências, sobreposição e contexto | Asset, sub-regiões e estado |
|---|---|---|---|---|---|
| M-17 | **Bíceps braquial** | Braço anterior; vista anterior e anterior-oblíqua. | Superficial. Cabeças longa e curta pertencem à mesma classificação. | Processo coracoide e tubérculo supraglenoidal da escápula, úmero, tuberosidade radial e cotovelo como referências. O braquial está profundo; não o pintar sobre o bíceps intacto. As cabeças convergem distalmente. | AS-09, camada superficial. Cabeças visíveis como componentes, sem entradas próprias. Contexto: braquial e braquiorradial. Asset/licença pendentes. |
| M-18 | **Músculo braquial** | Braço anterior distal; vista anterior profunda e oblíqua. | Profundo ao bíceps braquial, junto à face anterior distal do úmero. | Refletir/afastar o bíceps para revelar o ventre do braquial. Úmero, articulação do cotovelo e tuberosidade/coronoide da ulna como referências. Não tratá-lo como uma cabeça do bíceps. | AS-09, camada profunda. Destaque independente. Contexto: bíceps braquial superficial. Asset/licença pendentes. |
| M-19 | **Braquiorradial** | Antebraço proximal lateral; vista lateral e anterior-oblíqua. | Superficial, na margem lateral do antebraço. | Mostrar o ventre entre a região supracondilar lateral do úmero e o rádio distal, com cotovelo e estiloide radial como referências. Não o classificar como extensor do punho por pertencer ao compartimento posterior/lateral; sua identidade no catálogo é própria. | AS-12, configuração lateral proximal. Destaque independente. Contexto: extensores radiais e braquial. Asset/licença pendentes. |
| M-20 | **Tríceps braquial** | Braço posterior; vista posterior, com recorte profundo complementar. | Cabeças longa e lateral superficiais; cabeça medial em plano profundo. | Afastar/refletir as cabeças superficiais para expor a cabeça medial. Referências: escápula, úmero, olécrano e tendão comum. Não sugerir que as três cabeças estão igualmente expostas na vista superficial. | AS-10, duas camadas. Uma classificação; cabeças podem ser diferenciadas visualmente, sem seleções independentes. Contexto: ancôneo. Asset/licença pendentes. |
| M-21 | **Flexores do punho e dos dedos** | Antebraço anterior; vistas anterior superficial, intermediária e profunda, com continuidade tendínea até a mão. | Grupo funcional: flexor radial do carpo, palmar longo (quando presente), flexor ulnar do carpo, flexor superficial dos dedos, flexor profundo dos dedos e flexor longo do polegar. | Expor progressivamente as camadas. Rádio, ulna, epicôndilo medial, retináculo dos flexores e trajetos tendíneos como contexto. Não incluir pronadores, braquiorradial ou musculatura intrínseca da mão no destaque. | AS-11, três configurações. Uma seleção destaca os componentes do grupo nas vistas correspondentes. Palmar longo deve respeitar a variação anatômica de presença. Asset/licença pendentes. |
| M-22 | **Extensores do punho e dos dedos** | Antebraço posterior; vistas posterior superficial e profunda, com continuação tendínea dorsal. | Grupo funcional: extensor radial longo do carpo, extensor radial curto do carpo, extensor ulnar do carpo, extensor dos dedos, extensor do dedo mínimo, extensor longo do polegar, extensor curto do polegar e extensor do indicador. | A camada profunda exige afastar os extensores superficiais. Rádio, ulna, epicôndilo lateral, retináculo dos extensores e tendões dorsais como referências. Excluir braquiorradial, supinador, ancôneo e abdutor longo do polegar. | AS-12, configurações superficial e profunda. Uma seleção de grupo; não converter os componentes em classificações separadas. Asset/licença pendentes. |
| M-23 | **Pronadores do antebraço** | Vista anterior superficial para pronador redondo e anterior profunda/distal para pronador quadrado. | Grupo funcional formado por pronador redondo e pronador quadrado, em camadas e regiões distintas. | Para o pronador quadrado, afastar estruturas superficiais e mostrar a região distal entre rádio e ulna. Referências: epicôndilo medial, rádio, ulna e membrana interóssea. Não os incorporar aos flexores do punho/dedos apenas por estarem no compartimento anterior. | AS-11, vistas superficial e profunda. Uma seleção destaca os dois componentes do grupo. Contexto: flexores extrínsecos. Asset/licença pendentes. |
| M-44 | **Supinador** | Antebraço proximal posterolateral; vista profunda, com obliquidade lateral para mostrar o envolvimento do rádio. | Profundo no compartimento posterior proximal. Músculo supinador individual. | Afastar os planos extensores superficiais que ocultam o músculo. Referências: rádio proximal, ulna, cabeça do rádio e cotovelo. Mostrar o trajeto ao redor do rádio; não incluir bíceps, braquiorradial ou extensores na máscara do Supinador. | AS-12, configuração profunda proximal. Destaque independente, conforme decisão consolidada nº 44. Não é complementar nem parte dos extensores. Asset/licença pendentes. |

### 3.4 Quadril e região glútea

Fontes principais: [S10], [S11] e [S12].

| ID provisório | Classificação | Recorte e vista principal/complementar | Camada e componentes | Exposição, referências, sobreposição e contexto | Asset, sub-regiões e estado |
|---|---|---|---|---|---|
| M-24 | **Glúteo máximo** | Região glútea posterior; vista posterior e oblíqua. | Superficial. Músculo individual. | Sacro, ílio, trocânter maior e trato iliotibial como referências. Cobre parte do glúteo médio e os rotadores profundos. Para exibir os planos profundos, afastar o máximo em vez de pintar estruturas sob ele. | AS-13, camada superficial. Destaque independente. Contexto: glúteo médio, trato iliotibial e rotadores. Asset/licença pendentes. |
| M-25 | **Glúteo médio** | Região lateral/posterior do quadril; vistas lateral e posterior-oblíqua. | Intermediária, profunda ao máximo em parte da região e superficial ao mínimo. | Refletir parcialmente o glúteo máximo para expor a porção posterior; a vista lateral pode mostrar porção do músculo sem remoção total. Ílio, linhas glúteas e trocânter maior como referências. | AS-13, camada intermediária. Destaque independente do máximo e do mínimo. Não transformar porções/fibras em entradas novas nesta etapa. Asset/licença pendentes. |
| M-26 | **Glúteo mínimo** | Região lateral/posterior profunda; vista lateral ou posterior-oblíqua. | Profunda ao glúteo médio. Músculo individual. | Afastar o glúteo médio; mostrar a posição sobre a face externa do ílio e a inserção no trocânter maior. Não destacar o médio simultaneamente como se fosse parte do mínimo. | AS-13, camada profunda. Destaque individual. Contexto: glúteo médio e cápsula articular. Asset/licença pendentes. |
| M-27 | **Tensor da fáscia lata** | Quadril anterolateral e coxa proximal; vista anterior-lateral. | Superficial. Ventre muscular individual que continua no trato iliotibial. | Crista ilíaca, espinha ilíaca anterossuperior, trocânter maior e trato iliotibial como referências. O trato é fáscia, não ventre muscular; não colorir todo o trato como se fosse parte contrátil do TFL. | AS-14. Destaque independente. Contexto: glúteo médio e trato iliotibial. Asset/licença pendentes. |
| M-28 | **Adutores do quadril** | Coxa medial; vistas anterior-medial superficial e medial profunda. | Grupo aprovado: adutor longo, adutor curto, adutor magno, grácil e pectíneo. Componentes podem aparecer em planos diferentes. | Expor adutor curto/magno e componentes profundos afastando a camada superficial. Fêmur, ramo isquiopúbico, sínfise púbica e tíbia medial como referências. O pectíneo exige atenção ao limite anterossuperior. Obturador externo permanece fora desta classificação, conforme a taxonomia aprovada. | AS-15, duas configurações em camadas. Uma seleção destaca o grupo, não cinco classificações. Contexto: obturador externo em vista profunda própria do grupo M-45. Asset/licença pendentes. |
| M-45 | **Rotadores laterais profundos do quadril** | Vista posterior profunda glútea e recorte complementar anterior/medial profundo para o obturador externo. | Grupo funcional: piriforme, obturador interno, obturador externo, gêmeo superior, gêmeo inferior e quadrado femoral. | Na vista posterior, afastar glúteo máximo, médio e mínimo para expor piriforme, obturador interno, gêmeos e quadrado femoral. O obturador externo **não deve ser fingido na mesma vista posterior**: exige recorte anterior/medial profundo próprio, por sua origem na membrana obturatória e inserção na fossa trocantérica. Referências: sacro, forame obturado, espinha/tuberosidade isquiática e trocânter maior/fossa trocantérica. | AS-13, vistas posterior profunda e anterior/medial complementar. Uma seleção destaca o grupo nas vistas pertinentes. Não incluir glúteos nem adutores no destaque. O obturador externo integra M-45 e permanece excluído de M-28 por decisão taxonômica do projeto. Asset/licença pendentes. |

**Nota taxonômica sobre M-45:** “Rotadores laterais profundos do quadril” é um agrupamento funcional do catálogo do WorkoutPlan. A inclusão do obturador externo nessa entrada é uma decisão explícita do projeto para o mapa; ela não afirma que todas as referências anatômicas organizem o músculo no mesmo compartimento topográfico. A vista adicional do obturador externo é obrigatória para evitar que o agrupamento funcional produza uma representação espacial enganosa.

### 3.5 Coxas, pernas, tornozelo e continuidade até o pé

Fontes principais: [S11], [S13], [S14] e [S15].

| ID provisório | Classificação | Recorte e vista principal/complementar | Camada e componentes | Exposição, referências, sobreposição e contexto | Asset, sub-regiões e estado |
|---|---|---|---|---|---|
| M-30 | **Reto femoral** | Coxa anterior; vista frontal ampliada. | Superficial e central no quadríceps. Músculo individual que cruza quadril e joelho. | Espinha ilíaca anteroinferior, fêmur, patela e tendão do quadríceps como referências. Cobre o vasto intermédio; afastá-lo para expor M-33. | AS-16, plano superficial. Destaque individual. Contexto: vastos lateral e medial. Asset/licença pendentes. |
| M-31 | **Vasto lateral** | Coxa anterior-lateral; vista frontal/oblíqua. | Superficial/lateral. Músculo individual. | Fêmur, linha áspera, patela e tendão do quadríceps. Manter limite claro em relação ao reto femoral e não confundir com tensor da fáscia lata proximal. | AS-16, camada superficial. Destaque independente. Contexto: trato iliotibial apenas como referência. Asset/licença pendentes. |
| M-32 | **Vasto medial** | Coxa anterior-medial; vista frontal/oblíqua. | Superficial/medial. Músculo individual. | Mostrar o contorno até a região medial da patela; sartório pode cruzar a região como contexto e não deve ocultar artificialmente o ventre. Fêmur e patela como referências. | AS-16, camada superficial. Destaque independente. Não criar uma classificação separada para a porção distal. Asset/licença pendentes. |
| M-33 | **Vasto intermédio** | Coxa anterior profunda; vista frontal após afastar o reto femoral. | Profunda ao reto femoral e entre os vastos lateral e medial. | Exige remoção/reflexão explícita do reto femoral. Mostrar a relação com a diáfise anterior do fêmur e o tendão do quadríceps. Não simular uma vista superficial em que o vasto intermédio apareça por transparência sem explicação. | AS-16, camada profunda. Destaque individual. Contexto: vastos lateral/medial e reto femoral afastado. Asset/licença pendentes. |
| M-34 | **Bíceps femoral** | Coxa posterior-lateral; vista posterior e lateral. | Cabeças longa e curta; a curta fica em plano mais profundo/distal e não cruza a articulação do quadril. | Tuberosidade isquiática, fêmur, cabeça da fíbula e joelho como referências. Afastar estruturas superficiais quando necessário para identificar a cabeça curta. Não unir semitendíneo à máscara. | AS-17, vistas superficial e profunda. Duas cabeças como sub-regiões visuais do mesmo músculo, sem classificações próprias. Asset/licença pendentes. |
| M-35 | **Semitendíneo** | Coxa posterior-medial; vista posterior. | Superficial em relação ao semimembranáceo, com tendão distal longo. | Tuberosidade isquiática, fossa poplítea e pata de ganso como referências. Distinguir o tendão fino do tendão/ventre do semimembranáceo, que fica mais profundo e largo. | AS-17, camada superficial. Destaque independente. Contexto: semimembranáceo e grácil/sartório sem destaque. Asset/licença pendentes. |
| M-36 | **Semimembranáceo** | Coxa posterior-medial; vista posterior profunda. | Profundo ao semitendíneo em parte relevante do trajeto; ventre mais largo e tendão distal próprio. | Afastar o semitendíneo para expor o semimembranáceo. Tuberosidade isquiática e côndilo medial da tíbia como referências. Não fundir os dois isquiotibiais mediais. | AS-17, camada profunda. Destaque individual. Contexto: semitendíneo superficial. Asset/licença pendentes. |
| M-37 | **Gastrocnêmio** | Perna posterior; vista posterior superficial, com recorte lateral para a relação com o sóleo. | Superficial. Cabeças medial e lateral do mesmo músculo. | Côndilos femorais, fossa poplítea, tendão calcâneo e calcâneo como referências. Mostrar as duas cabeças e sua convergência no tendão; não tratar o sóleo como parte da máscara. | AS-18, camada superficial. Cabeças medial/lateral reconhecíveis como sub-regiões, não classificações. Asset/licença pendentes. |
| M-38 | **Sóleo** | Perna posterior; vistas posterior e lateral após afastar o gastrocnêmio. | Plano profundo ao gastrocnêmio, com porções periféricas visíveis em algumas vistas. | Refletir/remover gastrocnêmio para expor o sóleo; mostrar a continuidade no tendão calcâneo e a relação com tíbia/fíbula. Não colorir o sóleo através de uma panturrilha superficial intacta. | AS-18, camada profunda intermediária. Destaque individual. Contexto: gastrocnêmio afastado. Asset/licença pendentes. |
| M-39 | **Dorsiflexores do tornozelo** | Compartimento anterior da perna; vista anterior. Recorte adicional do tornozelo e dorso do pé para os tendões. | Grupo funcional: tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro. | Mostrar os ventres no compartimento anterior e a continuidade dos tendões sobre o tornozelo. Tíbia, fíbula, retináculo dos extensores e dorso do pé como referências. O fibular terceiro é variável e deve ser representado sem sugerir presença universal. | AS-19, vista anterior e continuidade dorsal. Um destaque de grupo para os quatro componentes; não incluir fibulares longo/curto. Asset/licença pendentes. |
| M-40 | **Fibulares** | Compartimento lateral da perna; vista lateral, com recorte retromaleolar e plantar complementar. | Grupo: fibular longo e fibular curto. | Mostrar os dois ventres e seus tendões distintos atrás do maléolo lateral. O fibular longo cruza a planta em direção à base do primeiro metatarsal; o curto dirige-se à base do quinto metatarsal. Não incluir fibular terceiro, que pertence aos dorsiflexores. | AS-19, vista lateral e detalhe plantar do trajeto do fibular longo. Uma seleção de grupo, com longo e curto diferenciáveis. Contexto: retináculo dos fibulares e ossos do pé. Asset/licença pendentes. |
| M-42 | **Tibial posterior** | Compartimento posterior profundo da perna; vista posterior profunda e vista medial ampliada do tornozelo. | Profundo. Músculo individual entre os planos profundos do compartimento posterior, com tendão distal próprio. | Afastar gastrocnêmio e sóleo e distinguir o tendão dos tendões do flexor longo dos dedos e do hálux. O tendão passa atrás do maléolo medial e segue ao navicular/mediopé; mostrar maléolo medial, navicular e arco medial. Não confundir com dorsiflexores ou fibulares. | AS-18, terceira configuração e recorte medial obrigatório. Destaque individual do músculo e de sua continuidade tendínea. Contexto: FDL/FHL e túnel do tarso sem destaque. Asset/licença pendentes. |

### 3.6 Pescoço

Fonte principal: [S16].

| ID provisório | Classificação | Recorte e vista principal/complementar | Camada e componentes | Exposição, referências, sobreposição e contexto | Asset, sub-regiões e estado |
|---|---|---|---|---|---|
| M-43 | **Esternocleidomastoideo** | Pescoço anterolateral superficial; vista oblíqua, com recorte bilateral ou unilateral. | Superficial. Cabeça esternal e cabeça clavicular convergem no ventre superior. | Processo mastoide, esterno/manúbrio e terço medial da clavícula como referências. Mostrar as duas cabeças sem criar duas classificações e sem colorir automaticamente escalenos, esplênios ou musculatura cervical profunda. | AS-20. Destaque independente do trapézio. Cabeças identificadas visualmente, sem seleção separada nesta etapa. Contexto: triângulos cervicais e planos profundos discretos. Asset/licença pendentes. |

## 4. Dependências críticas entre assets, camadas e vistas

As relações abaixo são obrigatórias para que a produção não gere uma exposição anatomicamente enganosa.

| Dependência | Regra de produção |
|---|---|
| AS-02 → AS-03 | Para exibir romboides, supraespinal, infraespinal, redondo menor e redondo maior, a arte deve mostrar quais planos do trapézio, deltoide ou latíssimo foram afastados. Não basta mudar a cor sobre a prancha superficial. |
| AS-04 | Subescapular exige a face costal/anterior da escápula. Uma vista posterior não pode ser reutilizada como se mostrasse esta superfície. |
| AS-06 | Os eretores aparecem abaixo dos músculos extrínsecos superficiais, mas acima dos multífidos. Não incorporar multífidos nem quadrado lombar ao destaque. |
| AS-07 | A progressão oblíquo externo → oblíquo interno → transverso deve ser explícita. O reto abdominal tem vista anterior própria; interseções tendíneas são detalhes. |
| AS-08 | Quadrado lombar e psoas maior devem ser diferenciáveis na parede posterior. Iliopsoas precisa também de vista anterior profunda para mostrar o ilíaco e a continuidade até o trocânter menor. |
| AS-09 | O braquial só é apresentado após afastar/refletir o bíceps. O bíceps continua sendo a camada superficial. |
| AS-10 | A cabeça medial do tríceps exige vista profunda; as cabeças longa e lateral não devem ser simuladas como removidas sem indicação. |
| AS-11 | Pronador redondo e pronador quadrado pertencem ao mesmo grupo do catálogo, mas não ocupam a mesma vista/camada. Uma seleção do grupo precisa alcançar os dois componentes nas vistas correspondentes. |
| AS-12 | O Supinador exige recorte profundo proximal, distinto da vista superficial dos extensores. Braquiorradial mantém sua identidade própria na vista lateral. |
| AS-13 | Glúteo máximo, médio, mínimo e rotadores profundos precisam de estados sucessivos de exposição. O obturador externo exige vista anterior/medial profunda adicional; não pode ser omitido da seleção do grupo nem projetado falsamente na vista posterior. |
| AS-15 | Adutor curto/magno e a região superior do pectíneo necessitam de vista profunda. O obturador externo é excluído do destaque dos adutores por decisão do catálogo. |
| AS-16 | Vasto intermédio só deve aparecer depois de afastar o reto femoral. |
| AS-17 | Semimembranáceo precisa ser exposto em plano profundo em relação ao semitendíneo; a cabeça curta do bíceps femoral deve ser distinguível da longa. |
| AS-18 | Sóleo requer afastamento do gastrocnêmio. Tibial posterior requer camada posterior ainda mais profunda e detalhe medial do tornozelo. |
| AS-19 | Fibular longo e curto passam atrás do maléolo lateral; o longo precisa de continuação plantar. Dorsiflexores usam o compartimento anterior e o dorso do pé. |
| AS-20 | Esternocleidomastoideo deve aparecer isolado no plano superficial cervical; músculos profundos permanecem contextuais. |

## 5. Estruturas contextuais sem classificação própria

A presença de uma estrutura na prancha não cria uma classificação nem autoriza uma associação de exercício. As seguintes estruturas podem aparecer em baixa ênfase para orientação anatômica:

| Região | Estruturas contextuais | Limite de destaque |
|---|---|---|
| Ombro/escápula | Manguito rotador como nome de conjunto; levantador da escápula; peitoral menor; coracobraquial; cabeça longa do tríceps; cápsula e tendões. | O manguito não é uma quinta classificação. Cada um dos quatro músculos permanece independente. |
| Tórax/costas | Subclávio, intercostais, serráteis posteriores, fáscia toracolombar e multífidos. | Não incluir no peitoral maior, serrátil anterior ou eretores da espinha. |
| Abdômen/tronco | Piramidal do abdome, diafragma, psoas menor quando presente, multífidos e fáscias/aponeuroses. | Psoas menor não integra Iliopsoas. Quadrado lombar permanece independente dos eretores. |
| Braço/antebraço/mão | Coracobraquial, ancôneo, abdutor longo do polegar e músculos intrínsecos da mão. | Não incorporar aos grupos flexor/extensor do punho e dedos ou ao Supinador. |
| Quadril | Sartório, pectíneo em suas relações adjacentes, obturador externo fora de Adutores, cápsula articular e trato iliotibial. | O pectíneo integra Adutores conforme catálogo. O obturador externo integra M-45, não M-28. O trato iliotibial é fáscia. |
| Coxa/joelho | Sartório, poplíteo, plantar, tendão do quadríceps, patela, ligamentos e pata de ganso. | Grácil integra Adutores; não criar classificações para estruturas contextuais. |
| Perna/tornozelo/pé | Flexor longo dos dedos, flexor longo do hálux, intrínsecos dorsais/plantares, fáscia plantar, retináculos e tendões extrínsecos. | Intrínsecos do pé não constituem classificação nesta rodada. Fibular terceiro pertence somente aos dorsiflexores. |

## 6. Validação transversal por exercícios sentinela

Os exercícios abaixo são **testes de cobertura visual**, não associações automáticas. O nome do exercício, isoladamente, não determina predominância; técnica, amplitude, posição articular, trajetória, resistência e objetivo alteram a participação.

| Região | Exercícios sentinela | Famílias que precisam sustentar a inspeção |
|---|---|---|
| Ombro/cintura escapular | Elevação lateral, elevação frontal, crucifixo inverso, desenvolvimento, rotação externa e rotação interna. | AS-01, AS-02, AS-03 e AS-04. |
| Tórax/costas | Supino reto/inclinado, crucifixo, flexão com protração escapular, remada, puxada alta, pullover, encolhimento e face pull. | AS-01, AS-02, AS-03 e AS-05. |
| Abdômen/tronco | Crunch, sit-up, elevação de pernas, abdominal oblíquo, prancha, Pallof press, vacuum, inclinação lateral e extensão lombar. | AS-06, AS-07 e AS-08. |
| Braço/antebraço | Rosca direta, rosca Scott, rosca martelo, rosca inversa, extensão de cotovelo, flexão/extensão de punho, flexão/extensão dos dedos, pronação, supinação e pegada. | AS-09, AS-10, AS-11 e AS-12. |
| Quadril/glúteos | Hip thrust, agachamento, abdução, caminhada lateral com faixa, adução, flexão de quadril e rotação externa resistida. | AS-08, AS-13, AS-14 e AS-15. |
| Coxas/pernas | Cadeira extensora, leg press, mesa flexora, flexora sentada, flexão nórdica, panturrilha em pé e sentada. | AS-15, AS-16, AS-17 e AS-18. |
| Tornozelo/pé | Tibial raise, dorsiflexão, inversão, eversão, short-foot, flexão/extensão e abdução/adução dos dedos. | AS-18 e AS-19; estruturas intrínsecas do pé aparecem apenas como contexto. |
| Pescoço | Flexão cervical resistida, extensão cervical resistida, inclinação lateral e rotação cervical. | AS-20. |

Critérios de aprovação da validação:

- O músculo ou grupo deve ser identificável na vista/camada prevista.
- O destaque não pode incluir uma estrutura adjacente ou profunda apenas por proximidade visual.
- Um grupo precisa alcançar seus componentes aprovados, mesmo quando distribuídos em mais de uma vista.
- Não associar um grupo e um músculo componente para representar a mesma participação no mesmo exercício, salvo justificativa anatômica explícita de função/região distinta.
- Não preencher associações até o limite máximo de oito.
- Quando a execução não permitir inferir predominância com segurança, a ausência de classificação continua válida.

## 7. Referências anatômicas consultadas

As fontes sustentam identificação, topografia, camadas e relações anatômicas. Foram priorizados materiais anatômicos educacionais, capítulos de referência clínica e livros didáticos. A fonte anatômica não é, por si só, licença de reutilização de suas figuras.

- **[S01] NCBI Bookshelf — Anatomy, Shoulder and Upper Limb, Shoulder Muscles.** Componentes do manguito rotador, deltoide, redondo maior e referências da escápula/úmero.  
  https://www.ncbi.nlm.nih.gov/books/NBK534836/
- **[S02] Hospital for Special Surgery — Shoulder Muscle Anatomy.** Relação do deltoide superficial com o manguito e músculos escapulares.  
  https://www.hss.edu/health-library/move-better/shoulder-muscle-anatomy
- **[S03] Kenhub — Shoulder Muscles.** Camadas posterior superficial/profunda, trapézio, latíssimo, romboides e músculos intrínsecos do ombro.  
  https://www.kenhub.com/en/library/anatomy/shoulder-muscles
- **[S04] TeachMeAnatomy — Muscles of the Pectoral Region; Back Muscles.** Organização didática da região peitoral e das camadas do dorso. Referência editorial, não fonte de assets autorizados.  
  https://teachmeanatomy.info/upper-limb/muscles/pectoral-region/  
  https://teachmeanatomy.info/back/muscles/
- **[S05] OpenStax — Axial Muscles of the Abdominal Wall and Thorax.** Reto abdominal e camadas dos músculos planos anterolaterais.  
  https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax
- **[S06] NCBI Bookshelf — Anatomy, Abdomen and Pelvis: Abdominal Wall; Posterior Abdominal Wall Nerves (seção anatômica da parede posterior).** Camadas, quadrado lombar, psoas maior e ilíaco.  
  https://www.ncbi.nlm.nih.gov/books/NBK551649/  
  https://www.ncbi.nlm.nih.gov/books/NBK557605/
- **[S07] NCBI Bookshelf — Anatomy, Back, Muscles.** Colunas do eretor da espinha e distinção em relação a multífidos profundos.  
  https://www.ncbi.nlm.nih.gov/books/NBK537074/
- **[S08] OpenStax — Muscles of the Pectoral Girdle and Upper Limbs.** Braquial profundo ao bíceps, braquiorradial, pronadores e supinador.  
  https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs
- **[S09] NCBI Bookshelf — Anatomy, Shoulder and Upper Limb, Forearm Radius.** Camadas anterior e posterior do antebraço e localização dos músculos profundos.  
  https://www.ncbi.nlm.nih.gov/books/NBK544512/
- **[S10] NCBI Bookshelf — Anatomy, Abdomen and Pelvis, Obturator Muscles.** Obturadores e grupo funcional de rotadores laterais do quadril.  
  https://www.ncbi.nlm.nih.gov/books/NBK589636/
- **[S11] NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Thigh Muscles / Femoral Muscles.** Glúteos, compartimento medial, adutores e músculos posteriores da coxa.  
  https://www.ncbi.nlm.nih.gov/books/NBK482445/  
  https://www.ncbi.nlm.nih.gov/sites/books/NBK500008/
- **[S12] NCBI Bookshelf — Gluteus Medius Muscle; IMAIOS — Deep Gluteal Muscles.** Relações de camada entre glúteo máximo, médio e mínimo; componentes dos rotadores profundos.  
  https://www.ncbi.nlm.nih.gov/books/NBK557509/  
  https://www.imaios.com/en/e-anatomy/anatomical-structures/deep-gluteal-muscles-1541090092
- **[S13] NCBI Bookshelf — Anatomy, Abdomen and Pelvis: Femoral Region.** Quadríceps e localização profunda do vasto intermédio.  
  https://www.ncbi.nlm.nih.gov/books/NBK538501/
- **[S14] NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Hamstring Muscle.** Cabeças do bíceps femoral, semitendíneo e semimembranáceo e planos relativos.  
  https://www.ncbi.nlm.nih.gov/sites/books/NBK546688/
- **[S15] NCBI Bookshelf — Leg Anterior Compartment; Leg Posterior Compartment; Tibialis Posterior Muscle.** Compartimentos da perna, camadas posteriores e trajeto retromaleolar medial do tibial posterior.  
  https://www.ncbi.nlm.nih.gov/sites/books/NBK539725/  
  https://www.ncbi.nlm.nih.gov/sites/books/NBK537340/  
  https://www.ncbi.nlm.nih.gov/books/NBK539913/
- **[S16] Elsevier Complete Anatomy — Sternocleidomastoid Muscle; Cleveland Clinic — Sternocleidomastoid Muscle.** Cabeças esternal/clavicular, mastoide e limites superficiais cervicais.  
  https://www.elsevier.com/resources/anatomy/muscular-system/muscles-of-neck/sternocleidomastoid-muscle-left/19084  
  https://my.clevelandclinic.org/health/body/24939-sternocleidomastoid-scm-muscle

## 8. Licenças e direitos de uso dos assets

**Estado atual: pendente para todas as 20 famílias.** Nenhum arquivo visual candidato foi selecionado nesta etapa. Portanto, não há licença de asset marcada como verificada.

Regras para a seleção posterior:

1. Registrar, para cada figura/asset candidato, URL ou identificador do arquivo, autor, titular dos direitos e licença exata.
2. Verificar se a licença permite uso comercial, edição/adaptação, recorte, recoloração, redistribuição e incorporação a software.
3. Registrar atribuição exigida e eventuais restrições de compartilhamento pela mesma licença.
4. Verificar direitos por figura, não apenas pela licença geral do site ou livro; uma página educacional pode conter material de terceiros.
5. Não inferir autorização de uso a partir de acesso público, ausência de aviso de copyright ou presença em buscador.
6. TeachMeAnatomy permanece referência de estilo e organização, não fonte autorizada para copiar ou adaptar assets.
7. Enquanto a licença não estiver comprovada, o asset permanece bloqueado para incorporação. A alternativa é produzir ilustração original ou obter autorização explícita.

A licença das referências textuais e a licença de uma eventual imagem reproduzida delas são questões distintas. Nenhuma licença de imagem foi presumida nesta matriz.

## 9. Lacunas, riscos e decisões desta etapa

### 9.1 Pontos que exigem prova visual na produção

- **Subescapular:** confirmar que a vista mostra a face costal da escápula, e não uma projeção artificial sobre a face posterior.
- **Supinador:** confirmar que o ventre profundo proximal é distinguível dos extensores superficiais e que o rádio está corretamente orientado.
- **Rotadores laterais profundos:** confirmar a individualização dos músculos posteriores e a vista anterior/medial do obturador externo.
- **Tibial posterior:** confirmar o plano profundo e a passagem posterior ao maléolo medial, separada dos tendões FDL/FHL.
- **Vasto intermédio e semimembranáceo:** confirmar a exposição após afastamento dos músculos superficiais.
- **Oblíquo interno e transverso:** confirmar a progressão de camadas sem transparência visual enganosa.

Esses pontos são dependências de validação artística, não lacunas que justifiquem ampliar o catálogo.

### 9.2 Lacunas reais do catálogo

Nenhuma lacuna anatômica nova foi identificada que justifique uma 46ª classificação nesta rodada. A matriz cobre as 45 entradas vigentes. Músculos intrínsecos da mão, músculos intrínsecos do pé, levantador da escápula, musculatura cervical profunda, multífidos, peitoral menor e outros auxiliares permanecem complementares ou condicionados ao escopo futuro, conforme as decisões já aprovadas.

### 9.3 Decisões novas desta matriz

- Propor 20 famílias regionais compartilháveis e 44 configurações de vista/camada como conjunto mínimo de planejamento.
- Tornar explícita a vista anterior/medial profunda do obturador externo dentro da classificação funcional M-45.
- Planejar a continuidade tendínea do tibial posterior até o mediopé e dos fibulares até o tornozelo/pé, sem transformar essas estruturas em novas classificações.
- Planejar estados progressivos de exposição para músculos encobertos; não utilizar máscaras sobrepostas a camadas intactas.
- Não acrescentar classificações ao catálogo. As propostas são de produção visual, não de mudança de domínio.

## 10. Relatório de fechamento documental

| Indicador | Resultado |
|---|---|
| Classificações documentadas | **45 de 45** |
| Famílias regionais propostas | **20** |
| Configurações de vista/camada propostas | **44** |
| Classificações novas nesta etapa | **0** |
| IDs definitivos criados | **0** |
| Assets visuais produzidos | **0** |
| Assets candidatos com licença verificada | **0** |
| Exercícios sentinela usados como testes de cobertura | Todos os grupos regionais listados na seção 6 |
| Código, dados, polígonos ou migrações alterados | **Não** |

A matriz passa a ser a especificação de produção visual de referência. A aprovação de conteúdo não equivale à aprovação das futuras provas visuais; os pontos da seção 9.1 precisam ser inspecionados quando os assets existirem.
