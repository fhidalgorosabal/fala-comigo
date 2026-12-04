export type LearningLevel = 'A2' | 'B1' | 'B2';

export interface LearningLesson {
  readonly id: string;
  readonly level: LearningLevel;
  readonly title: string;
  readonly situation: string;
  readonly objective: string;
  readonly usefulPhrases: readonly string[];
  readonly practicePrompt: string;
  readonly required: boolean;
}

export const LEARNING_LEVELS: readonly LearningLevel[] = ['A2', 'B1', 'B2'];

export const LEARNING_CURRICULUM: readonly LearningLesson[] = [
  {
    id: 'a2-work-routine',
    level: 'A2',
    title: 'Explicar tu rutina de trabajo',
    situation: 'Conversas con alguien nuevo sobre tu trabajo y tus horarios.',
    objective: 'Describir tareas habituales, horarios y cambios sencillos.',
    usefulPhrases: [
      'Eu trabalho com…',
      'Normalmente eu começo às…',
      'Esta semana está diferente porque…',
    ],
    practicePrompt:
      'Converse comigo como uma pessoa que acabei de conhecer. Pergunte sobre meu trabalho e meus horários.',
    required: true,
  },
  {
    id: 'a2-change-plans',
    level: 'A2',
    title: 'Cambiar un plan',
    situation: 'Un amigo propone un plan, pero necesitas negociar el horario o el lugar.',
    objective: 'Invitar, aceptar, rechazar con cortesía y proponer otra opción.',
    usefulPhrases: ['Que tal a gente…?', 'Pode ser mais tarde?', 'Prefiro… porque…'],
    practicePrompt:
      'Convide-me para fazer algo no fim de semana. Se eu não puder, ajude-me a combinar outra opção.',
    required: true,
  },
  {
    id: 'a2-service-problem',
    level: 'A2',
    title: 'Resolver un problema con un pedido',
    situation: 'En un restaurante o cafetería, algo del pedido no salió como esperabas.',
    objective: 'Explicar el problema y pedir una solución de manera amable.',
    usefulPhrases: [
      'Desculpe, acho que houve um engano.',
      'Eu pedi…',
      'Você poderia trocar, por favor?',
    ],
    practicePrompt:
      'Faça o papel de atendente. Meu pedido veio errado e preciso explicar o problema com educação.',
    required: true,
  },
  {
    id: 'a2-transit-delay',
    level: 'A2',
    title: 'Explicar un retraso en el trayecto',
    situation: 'El transporte se retrasa y necesitas avisar o encontrar otra ruta.',
    objective: 'Explicar dónde estás, qué pasó y qué alternativa necesitas.',
    usefulPhrases: ['O ônibus atrasou.', 'Estou perto de…', 'Como faço para chegar a…?'],
    practicePrompt:
      'Converse comigo por telefone. Estou atrasado porque o transporte mudou e preciso explicar onde estou.',
    required: true,
  },
  {
    id: 'a2-home-repair',
    level: 'A2',
    title: 'Avisar sobre un problema en casa',
    situation: 'Necesitas explicar a un vecino o responsable que algo de la vivienda no funciona.',
    objective: 'Describir un problema cotidiano y acordar cuándo resolverlo.',
    usefulPhrases: ['A torneira está…', 'Isso começou ontem.', 'Quando você poderia vir?'],
    practicePrompt:
      'Faça o papel de responsável pelo imóvel. Vou explicar um problema em casa e combinar uma solução.',
    required: true,
  },
  {
    id: 'a2-past-weekend',
    level: 'A2',
    title: 'Contar qué hiciste el fin de semana',
    situation: 'En una conversación informal, alguien pregunta cómo estuvo tu fin de semana.',
    objective: 'Relatar actividades pasadas en orden y añadir una razón o reacción.',
    usefulPhrases: ['No sábado eu…', 'Depois disso…', 'Gostei porque…'],
    practicePrompt:
      'Pergunte como foi meu fim de semana e faça perguntas curtas para eu contar mais detalhes.',
    required: true,
  },
  {
    id: 'a2-appointment',
    level: 'A2',
    title: 'Coordinar una cita',
    situation: 'Llamas para pedir o cambiar una cita cotidiana.',
    objective: 'Indicar disponibilidad, confirmar hora y pedir que repitan información.',
    usefulPhrases: ['Tem horário na…?', 'Pode repetir, por favor?', 'Então ficou combinado para…'],
    practicePrompt:
      'Atenda uma ligação para marcar um horário. Dê algumas opções e confirme os detalhes comigo.',
    required: true,
  },
  {
    id: 'a2-shopping',
    level: 'A2',
    title: 'Comparar y cambiar una compra',
    situation:
      'En una tienda, preguntas por diferencias entre dos opciones o necesitas cambiar algo.',
    objective: 'Comparar características, preguntar el precio y explicar un cambio sencillo.',
    usefulPhrases: ['Qual é a diferença entre…?', 'Tem um tamanho maior?', 'Posso trocar?'],
    practicePrompt:
      'Seja atendente de uma loja. Ajude-me a comparar duas opções e depois a trocar um produto.',
    required: false,
  },
  {
    id: 'b1-negotiate-plans',
    level: 'B1',
    title: 'Organizar una salida en grupo',
    situation: 'Un grupo de amigos tiene preferencias y horarios distintos.',
    objective: 'Comparar propuestas, explicar preferencias y llegar a un acuerdo.',
    usefulPhrases: [
      'Por mim, tudo bem, desde que…',
      'Acho melhor… porque…',
      'Podemos combinar assim…',
    ],
    practicePrompt:
      'Participe de um grupo de amigos organizando um passeio. Apresente preferências diferentes e negocie comigo.',
    required: true,
  },
  {
    id: 'b1-travel-change',
    level: 'B1',
    title: 'Reorganizar un viaje',
    situation: 'Un cambio de transporte afecta una reserva o parte del itinerario.',
    objective: 'Explicar el problema, pedir alternativas y confirmar consecuencias.',
    usefulPhrases: ['Por causa do atraso…', 'Existe a possibilidade de…?', 'Só para confirmar…'],
    practicePrompt:
      'Trabalhe comigo para resolver uma mudança inesperada no transporte e reorganizar uma parte da viagem.',
    required: true,
  },
  {
    id: 'b1-share-experience',
    level: 'B1',
    title: 'Narrar una experiencia inesperada',
    situation: 'Cuentas a un conocido algo inesperado que ocurrió durante tu semana.',
    objective: 'Narrar acontecimientos con secuencia, contexto y una reacción personal.',
    usefulPhrases: ['Quando eu estava…', 'De repente…', 'No fim das contas…'],
    practicePrompt:
      'Peça que eu conte uma situação inesperada. Faça perguntas para eu explicar o contexto e o desfecho.',
    required: true,
  },
  {
    id: 'b1-neighborhood',
    level: 'B1',
    title: 'Hablar de un problema del barrio',
    situation: 'Conversas con vecinos sobre un problema local y posibles soluciones.',
    objective: 'Describir el problema, expresar una opinión y proponer una acción.',
    usefulPhrases: ['Na minha opinião…', 'Isso afeta…', 'Uma solução seria…'],
    practicePrompt:
      'Converse comigo sobre um problema do bairro. Discorde de uma ideia com educação e busque uma solução.',
    required: true,
  },
  {
    id: 'b1-return-or-complaint',
    level: 'B1',
    title: 'Hacer una reclamación con claridad',
    situation: 'Necesitas resolver un cobro o servicio que no coincide con lo acordado.',
    objective: 'Explicar antecedentes, aclarar qué necesitas y confirmar los próximos pasos.',
    usefulPhrases: ['O que aconteceu foi…', 'O combinado era…', 'Qual seria o próximo passo?'],
    practicePrompt:
      'Faça o papel de atendente. Vou explicar uma cobrança ou serviço diferente do combinado e pedir uma solução.',
    required: true,
  },
  {
    id: 'b1-work-feedback',
    level: 'B1',
    title: 'Dar y recibir comentarios en el trabajo',
    situation: 'Comentas cómo fue una tarea compartida y acuerdas una mejora concreta.',
    objective: 'Explicar qué funcionó, sugerir cambios y responder a otra perspectiva.',
    usefulPhrases: [
      'O que funcionou bem foi…',
      'Da próxima vez, poderíamos…',
      'Entendo seu ponto, mas…',
    ],
    practicePrompt:
      'Converse comigo sobre uma tarefa de trabalho que fizemos juntos e negocie uma melhoria para a próxima vez.',
    required: false,
  },
  {
    id: 'b2-negotiate-options',
    level: 'B2',
    title: 'Negociar opciones y justificar una decisión',
    situation: 'Debes elegir entre varias soluciones con ventajas y desventajas.',
    objective: 'Comparar alternativas, anticipar consecuencias y defender una recomendación.',
    usefulPhrases: [
      'Por um lado… por outro…',
      'O principal benefício seria…',
      'Levando isso em conta…',
    ],
    practicePrompt:
      'Apresente um problema com duas soluções possíveis e peça que eu compare os riscos e defenda uma escolha.',
    required: true,
  },
  {
    id: 'b2-workplace-conflict',
    level: 'B2',
    title: 'Resolver un desacuerdo en el trabajo',
    situation: 'Dos personas tienen expectativas distintas sobre una tarea compartida.',
    objective: 'Aclarar perspectivas, discrepar con tacto y acordar responsabilidades.',
    usefulPhrases: [
      'Acho que houve um desencontro sobre…',
      'Entendo sua preocupação; ao mesmo tempo…',
      'Podemos definir…?',
    ],
    practicePrompt:
      'Simule uma conversa profissional com um desacordo. Quero esclarecer os pontos de vista e chegar a um acordo.',
    required: true,
  },
  {
    id: 'b2-explain-news',
    level: 'B2',
    title: 'Explicar una noticia y sus implicaciones',
    situation: 'Hablas de una noticia cotidiana y de cómo podría afectar a distintas personas.',
    objective: 'Resumir un asunto, separar hechos de opinión y matizar conclusiones.',
    usefulPhrases: [
      'O ponto central é…',
      'Isso não significa necessariamente que…',
      'Uma possível consequência seria…',
    ],
    practicePrompt:
      'Peça que eu explique uma notícia que conheço. Ajude-me a distinguir fatos, opinião e possíveis consequências.',
    required: true,
  },
  {
    id: 'b2-community-proposal',
    level: 'B2',
    title: 'Proponer una mejora para la comunidad',
    situation: 'Presentas una propuesta y respondes preguntas o reservas de otras personas.',
    objective: 'Argumentar una propuesta, considerar objeciones y ajustarla con matices.',
    usefulPhrases: [
      'A proposta consiste em…',
      'Uma preocupação válida é…',
      'Poderíamos reduzir esse risco…',
    ],
    practicePrompt:
      'Participe de uma reunião comunitária. Vou apresentar uma proposta e você fará perguntas e levantará objeções realistas.',
    required: true,
  },
  {
    id: 'b2-cultural-perspectives',
    level: 'B2',
    title: 'Comparar perspectivas culturales',
    situation: 'Conversas sobre costumbres y diferencias sin asumir que una cultura es uniforme.',
    objective: 'Comparar experiencias, evitar generalizaciones y pedir aclaraciones con respeto.',
    usefulPhrases: [
      'Na minha experiência…',
      'Isso pode variar conforme…',
      'Não quero generalizar, mas…',
    ],
    practicePrompt:
      'Converse comigo sobre costumes do dia a dia. Ajude-me a comparar experiências sem fazer generalizações.',
    required: false,
  },
];

export function getLessonsForLevel(level: LearningLevel): readonly LearningLesson[] {
  return LEARNING_CURRICULUM.filter((lesson) => lesson.level === level);
}

export function getLessonById(lessonId: string | null): LearningLesson | undefined {
  return lessonId ? LEARNING_CURRICULUM.find((lesson) => lesson.id === lessonId) : undefined;
}
