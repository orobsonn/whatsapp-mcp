# Changelog

Todas as mudanças relevantes são registradas aqui, no formato Keep a Changelog.

## [Unreleased]

## [0.54.4] - 2026-11-30

### Fixed
- Clientes MCP nativos, como o Claude Code no terminal, conseguem se registrar e entrar: o OAuth aceita em produção o retorno HTTP por loopback (`localhost`, `127.0.0.1` ou `[::1]`), como prevê a RFC 8252. Antes só era aceito com `DEVELOPMENT = "true"`, e o registro voltava `invalid_client_metadata`. O login do dono pelo Access, o consentimento na tela e o PKCE continuam obrigatórios; usuário e senha na URL, fragmento e HTTP fora do loopback continuam recusados.

## [0.54.3] - 2026-11-05

### Fixed
- Consulta de mensagens pelo Telegram usa a mesma identificação canônica das transcrições, evitando recusa incorreta com `owner_tool_source_not_current` em conversas com áudio transcrito.
- Cartões de contato recebidos da Z-API preservam nome e números internacionais no arquivo e nas consultas do MCP. O dono pode indicar esse cartão para resolver o destinatário, sem confundir o remetente ou escolher um homônimo.
- Telefones múltiplos e extração incompleta ficam explícitos. Cartões não autorizam envio, não salvam contatos no aparelho e não recuperam conteúdo antigo descartado como não suportado.


## [0.54.2] - 2026-11-05

### Fixed
- Vídeos recebidos ou enviados como documento são ignorados, sem download nem inferência; deixam de ser classificados como PDF.
- Fotos capturadas em HEIC ou acima de 2 MiB preservam o original, com teto de 20 MiB e cópia JPEG privada de até 2 MiB para leitura. A conversão usa a fila existente e não publica metadados internos como memória. Uploads continuam com seus limites anteriores.
- PDFs recebidos completos com metadados após o marcador final podem ser arquivados. A leitura admite até vinte páginas com contratos e saída compatíveis, mantendo a confirmação de cobertura integral.
- O leitor aceita a revisão temporal já usada em mensagens editadas, com correspondência exata de versão e hash.
- Falhas do leitor preservam motivos fechados, distinguindo timeout, exceção e recusa de acesso. A leitura binária tem prazo próprio de dez segundos, sem nova tentativa de inferência incerta.

## [0.54.1] - 2026-11-05

### Fixed
- Sugestões para aprovação humana podem aguardar a decisão do dono sem expirar por tempo. Contexto, destinatário, identidade, autorização curta de execução e tentativa única continuam obrigatórios.
- Botões de sugestões antigas ou desatualizadas explicam por que nada foi enviado.
- O chat privado compacta contexto excessivo antes da inferência comum; falhas da solicitação atual geram aviso privado deduplicado e diagnósticos sem conteúdo pessoal.
- A curadoria diária processa até vinte fontes por passagem, salva o progresso e continua pelo cron após a conclusão confirmada do SDK, sem estender o limite de execução nem refazer decisões anteriores.


## [0.54.0] - 2026-11-03

### Added

- Ferramentas do MCP WhatsApp disponíveis ao dono pelo Telegram: mensagens, áudios, arquivos, destinatários, grupos, captura e administração, mediante pedido autenticado atual.
- Recibos de execução e revalidação da autorização antes dos efeitos. Retomadas incertas não repetem operações. Respostas autônomas continuam desligadas.


## [0.53.4] - 2026-11-03

### Fixed
- A curadoria exige recibo real de leitura completa antes de avaliar ou propor aprendizado com mídia bruta; tentativa pendente, falha ou parcial só autoriza registrar indisponibilidade. O guard também alcança confirmação e reconciliação de gravações.
- Áudio original resolve sua transcrição existente pelo arquivo/versões/hash e expõe a SourceRef textual autorizada, sem nova ASR e antes dos gates de processamento visual.
- Recibos de leitura são metadados privados, monotônicos por revisão e fonte, sem conteúdo, removidos na retirada/purga correspondente. Leitura produzida não certifica compreensão semântica.

## [0.53.3] - 2026-11-03

### Fixed
- O host recusa finalizar a passagem de curadoria enquanto houver fontes processáveis pendentes ou apresentadas sem decisão. A continuação aponta ao primeiro item abandonado, não consome aviso nem marca efeito concluído, reutilizando o hook nativo existente.
- JPEG completo com metadados após o marcador final passa por inspeção estrutural compartilhada; arquivo incompleto continua recusado. Downloads recebidos usam o MIME detectado entre imagens já suportadas e preservam o nome original, mantendo uploads estritos.
- Documento declarado como imagem é classificado como imagem na captura, em vez de PDF. Sem suporte novo a HEIC/vídeo nem aumento de limites.

## [0.53.2] - 2026-11-03

### Fixed
- Relatório privado de curadoria aplica o formato aprovado: emojis, gravações confirmadas agrupadas por contexto explícito, descarte separado de falta de evidência e orientação por assunto, sem códigos internos.
- Pendências da integração são descritas como eventos, com referências distintas por tipo/motivo e previsão de tentativa apenas quando registrada. Revisão parcial continua distinta de execução encerrada; o relatório não promete recuperação de conteúdo ausente.

## [0.53.1] - 2026-11-02

### Fixed
- A skill de escrita também fica disponível no Telegram privado quando o dono pede um rascunho em seu nome para outra pessoa. O estilo aplica-se ao trecho destinado ao terceiro; respostas e explicações ao dono continuam na voz do assistente. A curadoria permanece sem essa skill, e gerar ou aprovar um rascunho não autoriza envio.

## [0.53.0] - 2026-11-02

### Added
- Seleção explícita de GPT-6.1 Sol na API direta da OpenAI para as conversas nativas, com histórico preservado e contabilização vinculada ao modelo, incluindo a faixa superior de contexto.
- Skill de escrita em nome do dono no WhatsApp, com linguagem proporcional à conversa, proibição de travessões e orientação para não inventar providências, prazos ou remarcações. A base de estilo é preliminar e não comprova autoria humana de cada saída analisada.

### Changed
- Aplicação Flue organizada em `assistant/.flue/`, com agentes, ferramentas, skills, instruções e provedores em pastas próprias. Identidades, sessões, permissões e modo de aprovação existentes são preservados.
- Respostas a lembretes e avisos simples recebem orientação para confirmar somente o necessário, sem repetir a explicação recebida. A skill de escrita não é montada no Telegram nem na curadoria.

### Fixed
- Ensaio Node do operador de instalação carrega a skill Markdown com o empacotador do SDK, mantendo a verificação dos métodos reais após a organização do Flue.

## [0.52.6] - 2026-11-02

### Fixed
- Downloads pendentes deixam de ser bloqueados por jobs cujo arquivo já está pronto: a fila reconcilia esses recibos e seleciona somente mídia ainda pendente antes do limite de trabalho, sem baixar novamente arquivos prontos nem tomar leases ativos.
- Transcrição automática inclui áudios enviados capturados desde o marco de ativação existente, com os mesmos limites, permissões, cota, cache e proteção por versão. Consultas passam a mostrar esses áudios elegíveis como pendentes em vez de não solicitados.


## [0.52.5] - 2026-11-01

### Fixed
- Pedido explícito do dono registra FUP privado sem política própria usando `policyRevision=0`, com ausência, conversa atual, pausa, quarentena e retenção protegidas atomicamente. Não cria política, observação, captura, mandato nem envio ao grupo.
- A proveniência distingue esse lembrete: política criada posteriormente invalida a revisão zero no prazo, claim e publicação, inclusive no caminho legado. Fontes de grupo continuam sujeitas aos controles de conhecimento existentes.
- Erros identificam `policyRevision`, `conversationId` ou `source` sem conteúdo privado. A entrada de fonte permanece estrita em `{id, revision}`, com versão e hash derivados no servidor; catálogo, skill e documentação foram reconciliados.

## [0.52.4] - 2026-11-01

### Changed
- A instalação própria passa a contabilizar inferência sem veto monetário diário ou global, por decisão explícita do dono. Histórico, reservas e custos incertos permanecem registrados; períodos novos abrem somente a conta de contabilização.
- Modelo nativo, compactação e mídia respeitam a configuração de contabilização. O comportamento com teto continua disponível quando escolhido explicitamente; pausa, retenção, autorizações e prevenção de duplicação permanecem ativos.

### Fixed
- Gasto conhecido acima da estimativa reservada não descarta a resposta nem bloqueia automaticamente a conta quando a instalação está sem teto monetário. O consumo real continua sendo registrado.

## [0.52.3] - 2026-10-31

### Fixed
- Curadoria diária usa contexto privado novo por passagem e conserva a mesma sessão na retomada, sem apagar o conhecimento compartilhado ou invalidar recibos antigos.
- Diário da curadoria registra assunto, escolha e motivo, incluindo não aprender; vincula fonte/versionamento, modelo/instruções e todas as operações de conhecimento. Confirmação de escrita continua dependendo dos recibos reais, com retirada dos textos derivados.
- Resumos privados no Telegram mostram exemplos concretos do que foi guardado/não guardado, motivos e referências. Separam pendências técnicas de uma pergunta ou ação explícita do dono; execuções antigas sem descrição não recebem justificativa inventada.


## [0.52.2] - 2026-10-31

### Fixed
- Configuração da instalação da assistente e descoberta de memória ficam declaradas no Worker MCP, impedindo que uma publicação normal remova a ligação necessária a consultas e cadastros de FUP.
- Afinidade do servidor ausente ou inválida retorna `assistant_unconfigured`, preservando `invalid_input` para erro no pedido do cliente. Nenhum valor de configuração é exposto.
- Cadastro autenticado de FUP com data passa a inscrevê-lo atomicamente no agendador nativo ativo, para retorno privado ao dono no Telegram. A inscrição conserva vínculo, sessão, fonte, retenção, revisão e idempotência; não adota backlog nem autoriza envio WhatsApp.

### Validation
- Regressão na configuração real de publicação e nas consultas `projects`, `follow_ups` e `follow_up`. Cadastro, releitura e repetição idempotente de FUP com datas civis passam pela entrada HTTP MCP e pelo handler real com D1 sintético.
- Prazo de FUP cadastrado pelo MCP gera evento privado na sessão do dono. Troca de vínculo/ativação, pausa, retirada da fonte, retenção e reagendamento são verificados; recuperação do recibo independe de permissões posteriores, sem repetir a escrita.

## [0.52.1] - 2026-10-30

### Fixed
- Mensagens com prazo de desaparecimento passam a ser arquivadas e consultadas normalmente, incluindo anexos. Removido o bloqueio indevido de captura; visualização única e registros antigos já descartados continuam protegidos.

## [0.52.0] - 2026-10-30

### Added
- Sessões contínuas nativas do Flue por conversa WhatsApp e uma sessão do dono no Telegram entre tópicos. A IA escolhe ferramentas, consulta originais e conhecimento, aprende relações e pode responder, silenciar ou pedir orientação.
- Cognee compartilhado entre bots, curador e GPT pelo MCP existente `assistente_memoria`, com entidades, relações, evidências e operações idempotentes de consulta, ensino, correção e retirada.
- Curador nativo incremental com janela civil America/Fortaleza, decisões de aprendizado da IA, recibos por fonte e resumo privado. Rotina habilitada para03:00; transição de resumo diário para somente erros/ajuda exige confirmação posterior do dono.
- Sugestões WhatsApp no Telegram mostram destinatário, mensagem ou tipo do anexo recebido, legenda verificável, resumo da IA e resposta integral. A aprovação vale somente para aquele texto/destino; descarte não envia.
- Conversas individuais são analisadas por padrão com exclusões persistentes; grupos entram por inclusão explícita e podem receber sugestões relevantes sem menção. Leitura autorizada de outra conversa não concede permissão para participar dela.
- Ferramentas nativas GitHub somente leitura, Calendar com títulos e gestão autorizada de eventos próprios únicos, além de missões/retornos explicitamente vinculados à sessão do dono. Agendamento não executa o backlog legado de FUP.

### Changed
- DeepSeek selecionada como padrão das sessões e da interpretação visual, preservando histórico Flue, ferramentas, reservas e recibos anteriores.
- O contexto fixo de três textos/8KiB foi substituído por busca e leitura paginadas escolhidas pelo agente, com continuidade/compaction nativas. Paginação operacional não é limite total do acervo.
- Inferência mantém reserva antes do transporte, recibos e teto histórico global de testes; dados financeiros incertos não são apagados por retomada, migração ou retirada de contexto.

### Fixed
- Validade de autorização de envio é conferida após o retorno do Own; consulta lenta não invalida prova recém-emitida nem aceita prova vencida em trânsito. Aprovação, limite de validade e claim único permanecem obrigatórios.
- `assistente_controlar` diferencia a ausência da política necessária a `fup.put` de uma falha interna genérica; datas com timezone, referências e replays foram verificados sem executar follow-ups reais.
- Conversas nativas herdam a recuperação do Flue após interrupção. A leitura de mídia remove uma conferência completa duplicada, preservando a releitura da fonte, a autorização posterior e o guard final. As etapas internas da percepção conferem a tarefa e o arquivo, mantendo a verificação completa do histórico na entrada/saída e antes de seu uso.
- Materialização de captura volta a tentar leituras indisponíveis após três falhas, com backoff persistido e sem reativar mensagens já respondidas. O agendador respeita o próximo prazo antes de ocupar a fila.
- Leitura de imagens respeita o provedor DeepSeek selecionado, conserva recibos e reutiliza o mesmo arquivo. Legenda original acompanha a interpretação, inclusive quando o anexo fica pronto depois; recuperação de entrada já respondida termina sem nova inferência.
- Recebimento confirma o registro durável antes da admissão nativa, com recuperação da ponte sem confundir ACK com processamento pela IA.
- Primeira identidade de cada entrada Telegram e canal do dono são fixados atomicamente; replay anterior à retirada não reabre contexto removido. Falha de turno do SDK não descarta a próxima entrada válida.
- Correção/retirada de fontes invalida uso e aprovação em contextos dependentes, incluindo histórico/compaction. Purga preserva recibos mínimos, custos e tombstones de idempotência.
- Resposta manual, entrada nova, alteração de destino/autorização ou prova telefone/LID contraditória invalidam propostas. Source conserva preparo idempotente, claim único e reconciliação de aceito/entregue/incerto, sem repetir efeitos incertos.
- Prévia de imagens/PDFs usa observação Source autenticada; metadados e interpretação visual não são exibidos como citação literal. Assinaturas de nome e conteúdo recebido são escapados corretamente no Telegram.
- Curadoria confirma páginas em uma chamada com resultados por item, conserva recusas/pendências e evita chamadas paralelas redundantes. Prazo total artificial de120s foi retirado; cancelamento e proteção operacional nativa permanecem.
- Aviso do curador conclui a revisão remota antes do prazo de transporte Telegram, conserva a verificação local final de todas as dependências e impede envio tardio depois de cancelamento ou pausa.

### Validation
- Imagem real interpretada pelo DeepSeek no Worker e explicada no Telegram; recuperação da legenda, ausência de legenda e reutilização/retirada do arquivo verificadas separadamente. Evidência185.
- MCP real criou relações consultadas pelo bot; correção e retirada foram verificadas em nova resposta e os dados fictícios foram limpos. Curador escolheu cinco relações legítimas posteriormente consultadas pelo MCP. Evidências158 e160.
- Bot real explicou código GitHub, consultou títulos/horários, criou/editou/excluiu o mesmo evento Calendar com leitura independente no Google e enviou lembrete confirmado pelo dono. Evidências161,165 e166.
- Curadoria real concluiu no Flue com cobertura parcial:158avaliadas,1aprendizado creditado,88indisponíveis e204lacunas de captura explícitas. O agente gravou memória adicional recuperada pelo MCP; o resumo anterior desse dia já estava aceito, sem novo aviso nesta retomada. Evidências170 e187.
- Pergunta real ao dono recebeu orientação vinculada, retomou a mesma conversa e gerou sugestão. O dono aprovou; após corrigir o relógio da autorização, a mesma ação foi retomada operacionalmente e aceita pelo provedor, com uma mensagem enviada capturada e texto exato. Isso não comprova entrega/leitura nem callback ininterrupto após a correção. Evidência188.

### Notes
- Marco de uso em aprovação: continuidade, ferramentas, memória compartilhada, orientação e envio aprovado possuem provas reais. Curadoria conserva cobertura parcial. Crescimento/restauração, divulgação e decisões de autonomia também têm ensaios controlados, sem promessa de escala ilimitada ou confidencialidade perfeita. Custos medidos e projeção permanecem separados de fatura reconciliada.
- Respostas autônomas permanecem desligadas. Aceito pelo provedor não equivale a entregue/lido. Contratação de infraestrutura não foi autorizada por esta implementação.

## [0.51.0] - 2026-10-28

### Added
- Diálogo privado do dono no Telegram conectado ao Flue, à fila durável e aos leitores/controladores existentes. Perguntas recebem respostas no tópico original; notas e missões podem ser criadas, consultadas e administradas em português.
- Respostas sobre projetos GitHub a partir de até cinco arquivos da branch padrão, fixados no mesmo SHA, com seleção e síntese separadas. Credencial própria permite leitura de todos os repositórios do dono, sem expiração configurada; não permite escrita.
- Consulta reativa ao texto capturado do WhatsApp, incluindo derivados já existentes com proveniência explícita. Recorte de até três fontes atuais; não habilita envio, participação automática ou busca semântica global.
- Ensino, consulta, correção e retirada de notas pelo Telegram; políticas de observar/ignorar/excluir conversas com identidade e revisão congeladas, usando os controladores canônicos.
- Agenda com títulos e criação, edição e exclusão por pedido explícito do dono, usando OAuth próprio de gestão. Primeiro caminho atende eventos únicos na agenda principal, organizados pelo dono e sem convidados.

### Changed
- Respostas com espaçamento, formatação e símbolos de estado. Agenda usa cabeçalho/data, horário e título, sem os rodapés removidos por pedido do dono.

### Fixed
- Conteúdo de pesquisa reutiliza o corpo durável das fases, evitando duplicação no limite de32KB do episódio. Recuperação conserva o payload antigo exato, sem nova cobrança ou seleção de contexto.
- Hashes do Plan e da outbox compartilham a mesma canonicalização. Conclusão histórica confere envelope, recibos e envio sem reenviar a resposta; reconciliação deixa de ser bloqueada por episódios sem Plan.
- Diálogo nativo tem teto compatível de120segundos, mantendo os limites originais do turno/lease e uma tentativa. Contexto WhatsApp limitado preserva os guards dentro da profundidade SQL suportada.
- Seleção/intent usam esforço explícito `none`; síntese usa `low` e4000tokens, mantendo modelo/caps. IDs de citação são restritos aos documentos enviados, com verificação literal no host.
- Proveniência distingue mensagem, transcrição e outro texto derivado. Remetente não é apresentado como identidade comprovada de quem fala no áudio.
- Uma citação inválida omite a afirmação inteira, preservando pontos independentes sustentados com aviso de resposta parcial. Sem ponto válido, conserva o fallback; nenhuma citação é remapeada ou aceita por aproximação.

### Validation
- Ensaios reais no bot comprovaram resposta útil sobre código público/privado, WhatsApp privado/grupo, ciclo de ensino→consulta→correção→consulta atual→retirada e política observe→ignore. Respostas conservam uma tentativa e conclusão nativa verificável.
- Calendar criou, editou e excluiu o mesmo evento técnico com readbacks independentes no Google. Falhas de quota, tamanho, citação, contexto desatualizado e saída vazia permanecem registradas, sem serem contadas como sucesso.
- Revisão adversarial, CI e readbacks do marco vinculados ao SHA e ao asset da release. Evidências: [GitHub](docs/construcao-assistente/evidencias/144-github-telegram.md), [WhatsApp](docs/construcao-assistente/evidencias/144-whatsapp-telegram.md), [agenda](docs/construcao-assistente/evidencias/144-calendar-telegram.md) e [memória/políticas](docs/construcao-assistente/evidencias/144-memory-controls-telegram.md).

### Notes
- WhatsApp automático permanece desabilitado e as rotinas contínuas pausadas. O marco atende uso reativo e ensaios delimitados em sombra; ampliar/medir corpus precede ativação contínua. Avaliação longitudinal e benefício humano permanecem desconhecidos até o piloto.
- Google continua External/Testing, sujeito à renovação de consentimento desse perfil. Séries, convidados, escrita proativa Calendar e compreensão de todo o acervo não fazem parte deste aceite. Custos/incertezas e infraestrutura permanecem separados na [auditoria](docs/construcao-assistente/evidencias/piloto-canais-proprios-20261027.md).

## [0.50.0] - 2026-10-27

### Validation
- Homologação dos quatro tópicos Telegram próprios: uma notificação real por tópico, duas revisões e duas aprovações simuladas pelo navegador autenticado, com quatro respostas confirmadas no servidor.
- Uma única repetição de botão consumido, ainda válido e com decisão atual, conservou integralmente os quatro recibos/estados após POST200 correlacionado. Não se alega captura do corpo `denied`, leitura humana ou avaliação de utilidade.
- Marco próprio da #48 após a publicação0.49.0/#140, sem novo código funcional ou inferência. Evidências preservam o estado histórico da decisão, a configuração GitHub somente pública, Calendar readonly, custos e limites. [Matriz de aceite e prova real](docs/construcao-assistente/evidencias/48-telegram-review.md).

### Notes
- Sombra/pausa continuam ativas; nenhuma capacidade de WhatsApp automático ou escrita Calendar foi habilitada. Cobertura parcial, utilidade longitudinal, validade Google de7dias e permissão AppleEvents ainda habilitada no Chrome permanecem explícitas na [auditoria](docs/construcao-assistente/evidencias/piloto-canais-proprios-20261027.md).

## [0.49.0] - 2026-10-27

### Added
- Execução pontual Owner em sombra com operação, projeto, corpus, prazo e orçamento vinculados, reutilizando os ledgers de ingestão, busca, episódio e diário. Operador local autenticado avança somente a operação selecionada, mantendo o processamento global pausado.
- Inspeção nominal somente de leitura para metadados da operação existente, com snapshot durável atômico, geração atual e distinção entre ticket ausente e corrompido. Não reabre tentativas incertas ou grants expirados.
- Recuperação separada e limitada do primeiro bootstrap Owner quando o Core comprova falha anterior ao dispatch. Preserva a tentativa expirada, custos e arquivo anterior; admite uma única linhagem com autoridade nova, mesmo wire/epoch e manutenção atômica sem modelo.
- Diagnóstico de falhas na admissão de modelo registra somente etapas estáticas e tempo decorrido, sem conteúdo, identificadores, SQL ou erros brutos.

### Fixed
- Composição das autorizações de modelo usa parâmetros D1 ordenados para preservar todos os predicados sem exceder o limite de bindings repetidos. Recuperação de recibos completos mantém acesso atual às fontes; retenção remove caches dependentes sem apagar custos.
- Bootstrap pontual recusa ausência do alias de imagem antes de reservar ticket, criar índice ou iniciar processo. Uma tentativa anterior incerta continua preservada.
- Container já ativo conserva o timeout de inatividade após reinício do Durable Object. O avanço Owner confirma checkpoint antes de retornar `indexed`, preservando recibos completos caso a resposta do checkpoint se perca.
- Assinatura do catálogo Owner ordena as entradas no próprio agregado JSON, preservando sua igualdade quando os guards de cobertura e execução são compostos. Duas fontes inseridas na ordem inversa dos IDs não são mais recusadas por uma mudança de ordem da consulta.

### Notes
- Homologação cloud própria publicou uma proposta atual pelo diário normal e enviou quatro notificações privadas. Os quatro callbacks registraram revisões/simulações e a repetição de botão consumido conservou os mesmos recibos, sem novo efeito. Uma resposta anterior com citação não literal foi recusada, conservando recibos e custos. O ensaio recusa índice com originais fora do manifesto; não constitui validação geral de múltiplos projetos ou operação longitudinal.
- Leitura GitHub própria configurada somente para o repositório público autorizado, sem token: README em commit fixado, paginação completa da raiz e repositório desconhecido recusado. Calendar próprio permanece somente leitura. [Provas, limites e auditoria](docs/construcao-assistente/evidencias/piloto-canais-proprios-20261027.md).

## [0.48.1] - 2026-10-27

### Fixed
- Renovação OAuth agora usa uma autoridade SQLite por instalação, com commit atômico e recuperação da mesma resposta após concorrência, resposta perdida ou reinício. Tokens substituídos têm tolerância fixa de 60 segundos; a autorização conserva seu vencimento original.
- Falha temporária de banco/configuração responde 503 sem revogar a autorização; páginas humanas mantêm a orientação de recuperação.

### Security
- Importação única e limitada dos registros OAuth existentes, sem retorno ao KV após a migração. Recibos criptografados e vinculados a dono/origem/epoch/requisição, com revalidação de cliente, grant e revogação.
- Limites separados de cadastro público e emissão preservam espaço para renovar conexões existentes. Nenhuma ferramenta nova de envio ou acesso a dados foi criada.

### Validation
- Suíte geral: 1.355 testes; testes nativos adicionais de OAuth: 13, incluindo concorrência, reinício, falha de commit, revogação, expiração e saturação de cadastro. TypeScript e build/dry-run verificados antes da publicação.

## [0.48.0] - 2026-10-27

### Added
- Conclui a consulta/proposta Calendar da #51 com consentimento próprio somente leitura, autorização canônica privada, allowlist da agenda principal e chamadas reais no cliente MCP.

### Validation
- Consulta real observou conflito; proposta real conservou destinatário do input, UTC/local/fuso e `reservation=not_created`. Credencial0600 e oito secrets próprios, sem alteração dos29 bindings anteriores, módulos, cron ou pausa. Snapshot imediato falhou e a recuperação usou a baseline anterior verificada, sem repetir mutação. [Matriz de aceite e limites](docs/construcao-assistente/evidencias/51-calendar-google-real-20261027.md). CI do commit desta versão é gate antes da tag/release.

### Notes
- Google permaneceExternal/Testing, com validade curta do refresh token e necessidade de renovação para piloto mais longo. #48 e piloto integral continuam pendentes. Cinco tópicos antigos/de pareamento removidos a pedido do dono, com ACKs; os quatro atuais foram preservados. Sem novo runtime, inferência paga, WhatsApp automático ou escrita Calendar; rotinas seguem em sombra e pausadas.

## [0.47.0] - 2026-10-27

### Added
- Conclui o vínculo privado Telegram da #47 com revogação real pelo MCP autenticado, recusa enquanto revogado e novo pareamento por dois desafios no Chrome solicitado pelo dono.

### Validation
- Estado observadoactive1→revoked2→active3; agregados privados confirmam mesmo dono/chat, corte de ativação avançado e nenhum inbox antigo pendente. Os quatro tópicos da nova revisão ficaramready, sem reset/reuso dos anteriores. Matriz dos cinco critérios e limites em [evidência #47](docs/construcao-assistente/evidencias/47-revogacao-revinculo-real-20261027.md). CI do commit desta versão é gate antes da tag/release.

### Notes
- Os quatro tópicos antigos ficam no histórico por pertencerem à revisão revogada. Callbacks reais (#48), consentimento/configuração Calendar (#51) e piloto integral continuam pendentes. Sem novo runtime, inferência paga, WhatsApp automático ou escrita Calendar; rotinas seguem em sombra e pausadas.

## [0.46.0] - 2026-10-27

### Added
- Conclui o controle Owner da #46 com discovery e comandos reais no cliente Zap autenticado, preservando a conexão OAuth existente. Nota/projeto/missão/mandato/FUP exercitados com fixtures sintéticas, replay, CAS, proveniência e retirada.

### Fixed
- Transporte Telegram usa o `fetch` nativo sem vinculá-lo à instância do adaptador; o vínculo indevido bloqueava o preflight e a criação dos tópicos no Worker real. Regressão nativa do bundle oficial cobre pareamento, quatro tópicos e repetição sem nova rede.

### Validation
- Catálogo do Zap atualizado na conexão existente: sete ferramentas novas disponíveis e comandos Owner exercitados pelo cliente autenticado. Configuração, vínculo e quatro tópicos Telegram reais confirmados; callbacks reais, revogação/revínculo e OAuth Calendar continuam pendentes. [Fronteiras e evidências](docs/construcao-assistente/evidencias/46-47-48-homologacao-local-20261027.md).
- Correção funcional `13d1998` integrada pelo PR139 com CI40494277416:1350 gerais/65 nativos, checks, builds, operadores Node e auditoria aprovados. Worker Owner recebeu somente os três módulos de produção, com hashes relidos; configuração, bindings, cron e pausa preservados. Os quatro tópicos reais ficaramready com IDs persistidos, sem zerar os dois preflights anteriores. CI do commit desta versão permanece obrigatória antes de tag/release.

### Notes
- A #46 é o marco concluído; #47/#48/#51 permanecem abertas para os gates próprios restantes. Sem WhatsApp automático, escrita Calendar, avaliação humana fabricada ou nova inferência paga. A instalação continua em sombra e pausada.

## [0.45.0] - 2026-10-27

### Added
- Formaliza a entrega da #126: resolvedor MCP autenticado para telefone internacional explícito, inclusive sem agenda/mensagens anteriores, reutilizando referências individuais estáveis nos preparos existentes de texto/imagem/PDF/áudio. O código funcional já está no Source6b4; esta fatia acrescenta evidência/documentação e versão, sem novo runtime.
- Skill Zap privada1.0.5 publicada com orientação para o resolvedor e seis ferramentas da assistente, preservando app, permissões e instruções legadas.

### Validation
- Matriz dos seis critérios,55 checks dirigidos originais e CI integrada596 aprovada com1350 gerais/64 nativos, sem reatribuir essas execuções ao novo commit de release. A nova versão exige CI verde no HEAD integrado exato antes de merge/tag/publicação. [Evidências e limites](docs/construcao-assistente/evidencias/126-resolucao-destinatario-vps.md).
- Diagnóstico MCP existente respondeu autenticado na versão0.40.0 com epoch/geração configurados. Isso não é teste live de conexão do provedor; catálogo continua32 ferramentas e não expõe as sete novas.

### Notes
- Homologação real de cliente/provedor e entrega WhatsApp permanecem documentadas pendentes, como pede o critério5 da #126; o gate explícito de cliente da #46 é separado. Skill publicada não prova refresh. Nenhum envio automático WhatsApp ou escrita Calendar foi habilitado; o caminho manual mantém sua autorização existente.

## [0.44.0] - 2026-10-27

### Added
- Contexto canônico privado do dono a partir de notas autorizadas de outros projetos, com descritores literais, suportes atuais e candidatos visíveis em consultas de fonte; a mensagem não precisa ter projeto/missão previamente atribuído (#57).
- Sidecars aditivos0027 conservam prova de contexto, audiência privada e status sem criar segunda tentativa por fonte/revisão. Extração/diário/resumo distinguem candidato não revisado, zero claims, contexto ausente, orçamento e resultado incerto.

### Fixed
- Descoberta Owner permanece independente do ator interlocutor: contexto, contagens, score/fingerprint e lacunas privadas não entram na resposta guest. Orçamento/pausa globais continuam valendo.
- Escopo atual completo, suportes, origem, catálogo inteiro e autorização são conferidos antes da admissão/publicação/leitura; retirada durante await, rename semântico, ACK perdido, legado e incerteza não geram repin/retry.
- Retenção remove contexto/derivados privados, preserva a âncora ainda ativa, trava de tentativa e financeiro, e trata ausência/corrupção de prova como bloqueio. Export/snapshot/restore/saúde incluem o novo schema.

### Validation
- Contraprovas D1 incluem catálogo por outra nota, isolamento guest, limite16 e overflow17, zero claims/claims positivos, revogação temporal, escopo trocado, publicação com ACK perdido, recibos/custos e purga. Resultados exatos e revisões em [evidências locais](docs/construcao-assistente/evidencias/57-owner-context-local.json).
- Ensaio cloud sintético atravessou captura, extração Owner privada, busca/checkpoint, Flue nativo e diário em sombra; duplicata, suporte retirado, correção/precheck de orçamento e retirada remota conservaram o financeiro. Recuperação G1 limitou-se à configuração/hash de vínculos elegíveis pré-admissão, mantendo recusas e pins; módulos oficiais/restauração de pausa e remoção do diagnóstico temporário foram verificados. [Evidências integradas e limites](docs/construcao-assistente/evidencias/57-integracao-sombra-vps.md). Publicação exige revisão final e checks do HEAD integrado exato do PR137; não constitui homologação de todos os canais ou processamento de todo o backlog.

### Notes
- Composição preserva a iniciativa em sombra da #128 e seus contratos de destinatário/envelope. Captura real continua ativa; atuação Own permanece pausada. Telegram, Google e catálogo novo no cliente são dependências explícitas. Nenhum envio WhatsApp ou escrita Calendar foi habilitado.

## [0.43.0] - 2026-10-27

- Conclui #56 com instalação própria reproduzível, schema26, bindings/secrets privados, ponte de captura e cron natural independente do operador local.
- Readbacks dos builds oficiais Source/Own preservam configurações, rotas, cron, namespaces e imagem. RPC real confirmou saúde/afinidade em sombra pausada; diagnóstico MCP existente respondeu autenticado na versão0.40.0.
- Rollback é de código/configuração compatível: não desfaz migrações, apaga ledger ou reativa trabalhos restaurados. Google, Telegram, catálogo novo no cliente e homologação funcional #57 continuam pendentes. [Evidências e limites](docs/construcao-assistente/evidencias/56-instalacao-integrada-vps.md).

## [0.42.0] - 2026-10-27

- Conclui #54 com instrumentação integrada de amostras, avaliações explícitas do dono, custo, latência, revisão e saúde; fixtures de owner_report não são julgamentos humanos reais.
- Smoke RPC no host em sombra pausada confirmou saúde/afinidade, amostra limitada de metadados e denominadores zero com fração/média nulas. Nenhum evento, assessment, modelo ou envio foi criado para preencher métricas.
- Ledger da instalação e histórico global do projeto permanecem distintos. Qualidade, utilidade e tempo de revisão reais continuam dependentes do piloto. [Evidências e limites](docs/construcao-assistente/evidencias/54-avaliacao-integrada-vps.md).

## [0.41.0] - 2026-10-27

- Conclui #55 com provas controladas na Cloudflare de export autenticado paginado, retirada antes da limpeza e snapshot selado restaurado em geração nova, inativa e em sombra.
- Confirma execução em hold após liberar writers, jobs antigos cancelados, purga de relações/permits/respostas e preservação dos custos agregados.
- Confirma coleta R2 sem apagar objetos referenciados ou de outra geração, incluindo perda de confirmação D1 explicitamente injetada. Readbacks e resultados incertos permanecem distinguidos; cópias externas continuam pendentes.
- Evidências com fontes sintéticas e classes produtivas até schema25. A migração27, ativação da geração restaurada, homologação do cliente e piloto integral continuam pendentes. Nenhum envio WhatsApp ou escrita Calendar pela assistente.

## [0.40.0] - 2026-10-27

### Added
- FUPs autorizados pelo pedido exato do dono ou mandato future_contact podem produzir proposta individual em sombra para destinatário sem histórico, reutilizando a referência de #126 e o envelope existente de texto/imagem/PDF/áudio (#128).
- Prova nominal de destinatário/envelope somente de leitura, com pins persistidos no comando, FUP, job, episódio e diário; proposta identifica mode=shadow e externalAttempted=false, sem ação enviável ou aceitação fictícia.

### Fixed
- Captura desabilitada no alvo não vira proibição de contato nem é reativada; fonte associada a atendimento retirado continua bloqueada. Política ausente ou revisão vigente ficam fixadas e mudanças posteriores recusam a proposta.
- Fonte, mandato, política, conexão e envelope são revalidados; expiração durante await não libera modelo, publicação ou leitura. Replay, concorrência e incerteza conservam a operação original, sem repin ou nova tentativa para contornar o estado.

### Validation
- Na branch do autor passaram 36 casos D1 dirigidos, TypeScript e contrato de imports puros, com adaptadores sintéticos; revisão independente aprovou a implementação. Um caso integrado Flue nativo foi incluído na suíte da CI da composição. [Contrato e limites](docs/construcao-assistente/128-INICIATIVA-SOMBRA.md) e [evidências locais](docs/construcao-assistente/evidencias/128-outgoing-local.json).

### Notes
- Entrega de engenharia em sombra: upgrade do CaptureReader e Own, RPC cloud, cliente MCP e fronteira real de contato continuam sem homologação própria. Nenhum envio WhatsApp, binding de envio ou escrita Calendar foi acrescentado; ativação futura não executa propostas antigas automaticamente. Não representa prontidão do piloto nem produto de campanhas/cotações.

## [0.39.0] - 2026-10-27

### Added
- Leitor GitHub com GET limitado a repositório/projeto autorizado e commit completo, arquivo/hash atribuídos e paginação que informa a cobertura observada (#50).
- Conteúdo consultado permanece dado privado ao dono; não concede controle nem é declarado implantado. Retirada do suporte canônico bloqueia a leitura.

### Validation
- Worker real leu README/blob/hash fixados e duas páginas cobrindo 22 entradas da raiz de um repositório público; repositório não autorizado e suporte retirado foram recusados. A primeira listagem falhou e foi preservada; uma repetição explícita do mesmo GET completou a leitura. [Evidência cloud e limites](docs/construcao-assistente/evidencias/50-github-cloud-vps.md).

### Notes
- RPC real recusou os dois inputs de URL inválida como ZodError, sem preservar detalhes do campo; essa limitação do diagnóstico está registrada. Acesso upstream privado/token e cliente MCP permanecem sem homologação própria. Allowlist temporária removida; nenhum modelo, envio WhatsApp ou escrita Calendar habilitado.

## [0.38.0] - 2026-10-26

### Added
- Revisão diária em sombra, única por período UTC, com pendências, silêncios registrados, lacunas, FUPs bloqueados e estado de pausa/orçamento (#53).
- Ciclos persistentes recuperam o mesmo item/recibo e não despejam notificações de períodos atrasados. Resumo identifica metadados cumulativos, sem alegar cobertura completa.

### Fixed
- Descoberta conserva a lacuna explícita de conversas cujo tipo ainda não foi observado, avançando o cursor sem interromper o cron ou inventar o tipo.

### Validation
- D1/workerd controlado cobre disputa de cron, deduplicação de atrasos, silêncios/FUPs e pausa/budget; a Cloudflare executou ciclos naturais completos em minutos distintos e manteve uma revisão do período, com processamento pausado. [Provas do scheduler](docs/construcao-assistente/evidencias/53-routines.md) e [cron natural](docs/construcao-assistente/evidencias/53-56-natural-cron-vps.md).

### Notes
- Entrega de engenharia do scheduler; Telegram real, inferência/Flue sem pausa e homologação completa do piloto mantêm gates próprios. Esta versão não habilita envios WhatsApp, escrita Calendar ou notificações Telegram.

## [0.37.0] - 2026-10-26

### Added
- Contexto de imagem/PDF capturado com reader nominal, parser isolado, original/hash preservados e derivado atribuído a extração de modelo; áudio reutiliza transcript existente, sem ASR novo (#52).

### Fixed
- Fonte autorizada com OriginScope/BudgetScope passa a produzir o fence nominal correto; o mesmo artefato pago do PNG é recuperado sem nova inferência ou rekey.

### Validation
- Três casos sintéticos na Cloudflare (PNG, PDF textual e escaneado), leitura/replay sem chamada nova e retirada remota/canônica recusando cache. Ledger novo liquidado em 4136 microUSD, com zero nova inferência incerta; histórico anterior preservado. Evidência: [ensaio cloud de mídia](docs/construcao-assistente/evidencias/52-media-cloud-vps.md).

### Notes
- O nome literal Iara/lara do PNG permaneceu ambíguo e não comprova identidade/autoridade. Nenhuma alegação de OCR universal, ASR real novo ou produto completo pronto para piloto. Mídia contínua, envios WhatsApp e escrita Calendar não são ativados por esta entrega.

## [0.36.0] - 2026-10-26

### Added
- Controlador de missões e FUPs versionados pelo comando autenticado do dono, com procedência atribuída, condição explícita, horário/fuso validados e avaliação sombra única por ocorrência (#49).
- Consulta separa estado do compromisso e estado da avaliação. Reagendamento/cancelamento invalidam trabalho antigo; ACK perdido e reinício recuperam o mesmo job/recibo, sem nova tentativa ou encerramento automático do compromisso.

### Validation

Critérios de #49 rastreados na [evidência do controlador](docs/construcao-assistente/evidencias/49-missoes-followups.md):

| Critério | Comportamento e prova |
| --- | --- |
| ac-12.231 | Pedido do dono ou candidato atribuído conserva fonte, revisão, autor, quote e condição; sugestão não concede autoridade. [D1/procedência](tests/assistant-followups.test.ts). |
| ac-12.232 | Reagendar invalida a ocorrência/job da versão anterior. [D1/reagendamento](tests/assistant-followups.test.ts). |
| ac-12.233 | Cancelar a missão bloqueia seus filhos, inclusive na corrida com admissão, preservando trabalhos de outra missão. [D1/cancelamento](tests/assistant-followups.test.ts). |
| ac-12.234 | Offset e fuso IANA/DST são conferidos; vencimento gera uma avaliação sombra, com replay da mesma identidade e compromisso intacto. [D1/fusos](tests/assistant-followups.test.ts), [Flue nativo/diário](tests/assistant-episodes.test.ts), [binding nominal](tests/assistant-owner-binding-runtime.test.ts). |

A base integrada `6171513` passou na [CI 40415132411](https://github.com/orobsonn/whatsapp-mcp/actions/runs/40415132411): 1277 testes gerais, 63 nativos, 4 OAuth, 9 quota e 33 instalação/operadores; tipos, ambos builds e auditoria sem vulnerabilidades. O [smoke cloud de 32 passos](docs/construcao-assistente/evidencias/56-cloud-bridge-and-owner-smoke-vps.md) comprovou a capability nominal, CRUD/replay/CAS e limpeza sintética, sem modelo ou envio; não substitui a prova de vencimento no Flue nativo.

### Notes
- Esta minor corresponde à entrega de engenharia da #49. A composição preserva trabalho integrado das demais entregas #46–48, #50–57 e #126, cujos critérios e homologações continuam separados; sua presença no código não conclui essas issues.
- Cliente MCP autenticado/refresh da #46, Telegram/Google próprios, continuidade operacional, mídia e homologação completa de #53/#56/#57 permanecem com gates explícitos nas [evidências da VPS](docs/construcao-assistente/ANDAMENTO-VPS.md). A preparação desta versão não prova esses gates nem prontidão do piloto.
- Envios automáticos de WhatsApp e escrita Calendar pela assistente permanecem desabilitados. Nenhum dado real, segredo, custo ou tentativa incerta é apagado ou reiniciado por esta versão.

## [0.35.0] - 2026-10-26

### Added
- Busca semântica persistente no contexto dos episódios, com inventário autorizado completo, ranking rastreável e lacunas explícitas acima da capacidade comprovada (#112).

### Fixed
- Preparação recusada retoma o mesmo alias sem efeitos; submit frio conserva o ticket existente. Operações compartilhadas entre aliases preservam incerteza e impedem nova execução após restart ou perda de ACK (#112).
- Callback real do runtime conserva a configuração semântica e só reconcilia o recibo exato sob autorização atual (#112).

## [0.34.0] - 2026-10-26

### Added
- Recuperação de checkpoint interrompido com candidato durável, owner/época e gates publicados atomicamente (#121).

## [0.33.0] - 2026-10-26

### Added
- Diário obrigatório e atômico de decisões em sombra, com pendências, incertezas e revalidação das fontes (#45).

## [0.32.0] - 2026-10-25

### Added
- Episódios Flue isolados em sombra, com contexto autorizado, orçamento persistente, retomada e revalidação de saída (#44).

## [0.31.0] - 2026-10-25

### Added
- Reader nominal de imagem/PDF capturado com limite de 2 MiB, integridade e revalidação de captura/privacidade antes e depois do R2 (#114).

## [0.30.0] - 2026-10-25

### Added
- Continuação persistente da busca canônica com cobertura atual, retomada de páginas e leitura manual durante pausa.

## [0.29.0] - 2026-10-25

### Added
- Reconstrução do índice com recibos exatos existentes, posse durável e recuperação homologada na Cloudflare sem novas chamadas de modelo.

## [0.28.0] - 2026-10-25

### Added
- Runtime oficial Flue com perfis isolados, sessões SQLite duráveis e prova integrada em workerd.

## [0.27.0] - 2026-10-25

### Added
- Comandos versionados do dono, com repetição segura e invalidação de trabalho antigo após mudanças de FUP.

## [0.26.0] - 2026-10-25

### Added
- Snapshots do Cognee são confirmados apenas após restauração e verificação das fontes; recuperação real na Cloudflare preserva chamadas e orçamento.

## [0.25.0] - 2026-10-25

### Added
- Contexto preserva originais e recusa seleções inválidas; linguagem operacional vinculada a recibos, com prova real e replay sem nova chamada.

## [0.24.0] - 2026-10-25

### Added
- Recuperação limitada de contexto autorizado com fontes e versões verificadas; continuação entre lotes segue como entrega separada antes do piloto.

## [0.23.0] - 2026-10-25

### Added
- Motor Cognee em Container restrito, integrado ao broker persistente e homologado com API real na Cloudflare.

## [0.22.0] - 2026-10-25

### Added
- Pausa e replay persistentes por conversa, com lacunas explícitas e admissão atômica de trabalho.

## [0.21.0] - 2026-10-25

### Added
- Broker de modelos com orçamento persistente, recibos recuperáveis e revalidação de acesso às fontes.

## [0.20.0] - 2026-10-25

### Added
- Materialização de fontes capturadas com versões, retirada e verificação de origem antes do uso (#70).

## [0.19.0] - 2026-10-25

### Added
- Orçamento persistente de inferência com reserva antes da execução e conservação de custos incertos (#37).

## [0.18.0] - 2026-10-25

### Added
- Fila persistente com autorização atual na admissão e publicação, recibos tardios e recuperação sem repetição de tentativa (#36).

## [0.17.0] - 2026-10-25

### Added
- Relações e afirmações atribuídas com referências canônicas, fonte vigente e cobertura limitada explícita (#38).

## [0.16.0] - 2026-10-25

### Added
- Leitura autenticada e restrita de snapshots da captura, com versões, limites e watermark por conversa (#69).

## [0.15.0] - 2026-10-25

### Added
- Fontes canônicas com versões, atribuição e controle de acesso por público, prova e mandato vigente (#35).

## [0.14.0] - 2026-10-25

### Added
- Ponte autenticada e retomável de metadados da captura, com inbox persistente e recibos por sequência (#34).

## [0.13.0] - 2026-10-25

### Added
- Feed transacional de mudanças em mídia, derivados e captura para a assistente (#33).

### Fixed
- Publicação de mídia com triggers D1 e conservação de R2 quando a confirmação do banco se perde.

## [0.12.0] - 2026-10-25

### Added
- Feed transacional de metadados para inserções, correções e retiradas da captura (#32).

### Fixed
- Callback sintético de exclusão alcança o normalizador existente após as verificações do webhook; emissão real pelo provedor ainda não homologada.

## [0.11.0] - 2026-10-25

### Added
- Missões, FUPs versionados, ocorrências únicas e jobs separados, sem confundir conclusão simulada com contato real (#31).

## [0.10.0] - 2026-10-25

### Added
- Pessoas e identidades comprovadas, projetos, políticas por conversa e mandatos versionados no banco da assistente (#30).

## [0.9.0] - 2026-10-25

### Added
- Schema canônico da assistente com fontes, versões imutáveis, tombstones e cursores separados; oito testes D1 (#29).

### Added
### Changed
### Fixed
### Removed

## [0.8.0] - 2026-10-25

### Added

- Runtime próprio da assistente em sombra, sem credenciais ou bindings de envio, com saúde e recusa explícita de ações externas.
- Plano rastreável de construção, revisão adversarial e build isolado obrigatório no CI.

## [0.7.0] - 2026-10-25

### Added

- Geração de MP3 com voz própria previamente cadastrada no Fish Audio via API na nuvem, desativada por padrão, com prévia autenticada e armazenamento privado.
- Registro persistente de geração, deduplicação concorrente e resultado incerto sem repetição automática; envio exige pedido explícito do dono e proposta vinculada ao arquivo final e destinatário, sem confirmação adicional após geração.

### Fixed

- Dependências transitivas body-parser e fast-uri atualizadas para remover avisos de segurança da base.
- Novas autorizações do GPT duram 30 dias absolutos, em vez de exigir reconexão diária; cadastro do cliente dura 90 dias e tokens de acesso continuam em cinco minutos. Autorizações existentes exigem uma reconexão para receber o prazo novo.
- Falhas inesperadas de armazenamento/runtime no OAuth respondem indisponibilidade temporária (503), com orientação de retry, em vez de acesso negado (403).


## [0.6.0] - 2026-10-21

### Added

- Transcrição automática dos áudios novos recebidos, com Whisper Turbo, fila limitada, cota diária e texto vinculado à versão da mensagem.
- Consulta e busca incluem transcrição separada do original, com estados de processamento, falha e pausa.
- Áudios recebidos de até 10 minutos e 20 MiB; uploads e envios preservam limites anteriores.

### Fixed

- Configuração de download passa a permitir a origem exata verificada das mídias recebidas; HTTPS, bloqueio de redirects e validação de conteúdo permanecem ativos.

## [0.5.2] - 2026-10-20

### Fixed

- Botões de atualização do Client-Token e conexão no GPT têm espaçamento próprio; conexão no GPT recebe estilo secundário, preservando o formulário e o comportamento móvel.

## [0.5.1] - 2026-10-20

### Fixed

- Página privada permite atualizar somente o Client-Token da Z-API em uma conexão já configurada, validando o aparelho antes de salvar.
- Token inválido ou formulário concorrente preserva a chave salva; instância, webhooks, OAuth, captura e histórico permanecem os mesmos.

## [0.5.0] - 2026-10-20

### Added

- Captura automática opt-out: padrão global ligado para conversas novas, descoberta autenticada pelo webhook e exceções persistentes por conversa.
- Migração estrutural idempotente mantém desativados antigos em revisão; métricas agregadas, lacunas e ferramenta de diagnóstico de captura.

### Fixed

- Guards transacionais impedem gravação de autor/mídia e conclusão de download após opt-out concorrente; propostas incluem revisão de captura.

## [0.4.2] - 2026-10-19

### Fixed

- Catálogo MCP publica os campos de preparar_envio em um objeto válido, preservando validação estrita por tipo e envio de imagem com legenda.
- Registros explicitamente marcados como não-grupo na resposta da Z-API deixam de bloquear a busca; paginação bruta, contagem de exclusões e limites preservados.
- Recusas HTTP explícitas mantêm o código sanitizado e encerram a ação como rejeitada; timeout, rede, 408 e resultado desconhecido continuam incertos, sem repetição automática.
- Instruções do Zap explicam localização automática de uploads e proíbem substituir silenciosamente imagem por texto.

## [0.4.1] - 2026-10-19

### Changed

- Upload, resultado, consentimento, confirmações, convites e erros seguem o padrão visual da configuração privada.
- Páginas humanas mostram nomes, ações e próximos passos sem JSON, hashes ou identificadores internos.
- O cliente pode consultar os dez uploads recentes da conversa sem pedir códigos ao dono; isolamento e compatibilidade JSON preservados.

## [0.4.0] - 2026-10-19

### Changed

- Autorização no chat para envios, criação de grupos e operações comuns; proposta retorna o canal exigido pelo servidor. Pedido humano com destino/conteúdo exatos pode autorizar sem pergunta repetida.
- Página Access reservada para exclusão/limpeza, redução de retenção, temporárias ativadas, remoção de pessoas/saída, administradores/permissões e vínculos com comunidades.
- Confirmações críticas mostram nomes, mudanças e consequências; IDs/JSON/hash ficam em detalhes recolhidos. Resultado da página também é legível.
- Auditoria registra `chat_client` ou `page`. Confirmação no chat é declaração do cliente autenticado, não prova humana independente. Integridade, expiração, isolamento e tentativa única preservados.


## [0.3.0] - 2026-10-19

### Added

- Página privada de primeira configuração da instância Z-API, com três campos, login Access do dono, nonce próprio e verificação antes da ativação.
- Credenciais cifradas com chave exclusiva do Worker, tentativa imutável e retomada após falhas, sem exibir segredos ao navegador/MCP/logs.
- Configuração de callbacks com recusa de integração estrangeira e readback; runtime em modo database fechado até conexão ativa.
- Plugin privado WhatsApp pessoal para GPT, OAuth/DCR e botão de conexão após configuração.
- Recursos Cloudflare exclusivos e publicação em whatsapp.robsonlins.com; testes de segurança/recuperação/roteamento e verificação visual mobile/desktop.

### Fixed

- Busca de contatos sincroniza automaticamente a agenda em lotes limitados, com continuação explícita e cache de 15 minutos separado por tipo; busca vazia consulta também cadastro de conversas, sem ler mensagens.
- Filtro combinado por nome e final do telefone (4–15 dígitos), sem tratar LID/grupo como telefone nem expor número completo.
- Sincronização manual não contamina a cobertura automática; conferir aparelho antes/depois do lote e preservar captura desabilitada.

- Consentimento OAuth permite o redirecionamento somente à origem validada do cliente; preserva nonce único e proteção de origem.
- Transporte fetch no Workers, normalização de credenciais coladas e contratos opcionais de callbacks da Z-API.

### Notes

- Primeira conexão apenas; alteração de conexão ativa exige fluxo específico futuro. Captura continua desabilitada até autorização por chat.
- Login, submissão da instância e consentimento no GPT pertencem ao dono. Zap autenticado no GPT e consulta paginada real à Z-API validados. Envios, alterações de grupos e download real de anexos recebidos não foram homologados.

## [0.2.0] - 2026-10-19

### Added

- Gestão das 35 operações documentadas de grupos/chats/associações de comunidade via 12 novas ferramentas MCP e união fechada de 26 ações.
- Criação/entrada, nome/foto/descrição, participantes e admins, permissões, convites privados, menções, organização/leitura/limpeza/exclusão/temporárias de chats e vínculos com comunidades.
- Propostas com alvos legíveis e compromisso privado, confirmação Access com purpose próprio, claim atômico e uma tentativa por ação; resultados parciais e recuperação local sem repetir efeito.
- Participantes/comunidades com referências próprias, metadados paginados e papéis desconhecidos explícitos; links de convite somente em página privada.
- Inventário com fontes oficiais, matriz de cobertura, manual e regressões de contrato, segurança, migração e jornada MCP/OAuth/Access.

### Fixed

- Identificadores oficiais `-group` preservados, menções resolvidas por referência interna e delay de 1–15 segundos.
- Exclusão local redige ações relacionadas inclusive a alvos secundários e grupos recém-criados; limpeza de ações antigas preserva estado mínimo e respeita epoch/geração.

### Notes

- Cobertura de software e contratos verificada com rede/dados sintéticos. Instância própria, deploy, permissões e comportamento real de WhatsApp/clientes continuam pendentes.
- API não documenta listagem de pedidos pendentes nem combinação de menções com mídia/resposta; aplicação de temporárias a grupos aguarda ensaio real.

## [0.1.0] - 2026-10-19

### Added

- Arquivo pessoal de conversas individuais/grupos, autores separados, deduplicação, edição, proteção de mensagens temporárias e cobertura com lacunas.
- MCP remoto com schemas fechados, OAuth/Access do dono e confirmação humana independente para envios/políticas/exclusão.
- Mídia privada em R2, captura durável limitada, upload/download com hash e transcrição de áudio selecionado com opt-in.
- Texto/imagem/PDF/áudio por adaptador Z-API, proposta imutável, uma tentativa e conciliação de status sem retry cego.
- Retenção opcional, exportação paginada, exclusão local recuperável, diagnóstico, manual, CI e smoke local.

### Fixed

- Replay de privacidade, concorrência em status, paginação de conteúdo grande e registro de interrupções de captura identificados na revisão independente.
- Conciliação de callback antes da resposta em chat sem captura e rejeição de formato não enviável antes da tentativa.

### Notes

- Software validado localmente; sem instância Z-API própria, deploy ou homologação real. Ativação pendente por instrução explícita do dono.
- Limites: arquivo até 2 MiB; conteúdo MCP até 128 KiB; WAV para arquivo/transcrição; áudio enviável Ogg/MP3/M4A. Sem OCR, importação retroativa ou administração de grupos nesta versão.

## [0.0.1] - 2026-10-19

### Added

- Marco zero: handoff documental, PRD e plano de implementação; repositório público próprio.
