import { jsPDF } from 'jspdf';
import type { RestaurantSettings } from '../types';

function buildManualDoc(settings: RestaurantSettings): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 20;
  const contentWidth = pageWidth - marginX * 2;

  const paintHeader = (pageNumber: number) => {
    doc.setFillColor(13, 13, 15);
    doc.rect(0, 0, pageWidth, 26, 'F');
    doc.setDrawColor(201, 164, 97);
    doc.setLineWidth(0.5);
    doc.line(0, 26, pageWidth, 26);

    doc.setTextColor(201, 164, 97);
    doc.setFont('times', 'bold');
    doc.setFontSize(17);
    doc.text(settings.brandName || 'Menuê', marginX, 13);

    doc.setTextColor(225, 220, 210);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('MANUAL OFICIAL DE OPERAÇÃO E GESTÃO ADMINISTRATIVA', marginX, 20);

    doc.setTextColor(170, 165, 156);
    doc.setFontSize(8);
    doc.text(`Página ${pageNumber}`, pageWidth - marginX, 15, { align: 'right' });
  };

  const paintFooter = () => {
    doc.setDrawColor(225, 220, 210);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 16, pageWidth - marginX, pageHeight - 16);
    doc.setTextColor(110, 108, 104);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      'ProboHub — Aplicativos específicos sob encomenda · https://probohubapp.com.br',
      marginX,
      pageHeight - 10
    );
  };

  let pageNumber = 1;
  paintHeader(pageNumber);
  paintFooter();

  let cursorY = 38;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 24) {
      doc.addPage();
      pageNumber += 1;
      paintHeader(pageNumber);
      paintFooter();
      cursorY = 38;
    }
  };

  const addSectionTitle = (num: string, title: string) => {
    ensureSpace(16);
    doc.setTextColor(168, 128, 56);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(num, marginX, cursorY);

    doc.setTextColor(20, 20, 24);
    doc.setFont('times', 'bold');
    doc.setFontSize(14.5);
    doc.text(title, marginX + 10, cursorY);

    cursorY += 3;
    doc.setDrawColor(201, 164, 97);
    doc.setLineWidth(0.35);
    doc.line(marginX, cursorY, marginX + 42, cursorY);
    cursorY += 6;
  };

  const addParagraph = (text: string) => {
    doc.setTextColor(45, 45, 50);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(text, contentWidth);
    ensureSpace(lines.length * 5.2 + 4);
    doc.text(lines, marginX, cursorY);
    cursorY += lines.length * 5.2 + 3.5;
  };

  const addBullet = (label: string, body: string) => {
    doc.setFontSize(9.8);
    const combined = `${label}: ${body}`;
    const lines = doc.splitTextToSize(combined, contentWidth - 6);
    ensureSpace(lines.length * 5 + 3);

    doc.setFillColor(201, 164, 97);
    doc.circle(marginX + 1.8, cursorY - 1.3, 0.9, 'F');

    doc.setTextColor(32, 32, 36);
    doc.setFont('helvetica', 'normal');
    doc.text(lines, marginX + 6, cursorY);
    cursorY += lines.length * 5 + 2.2;
  };

  // Intro callout box
  doc.setFillColor(248, 245, 238);
  doc.setDrawColor(214, 196, 160);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2, 2, 'FD');
  doc.setTextColor(25, 25, 28);
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.text(`Bem-vindo à Central de Excelência — ${settings.brandName || 'Menuê'}`, marginX + 5, cursorY + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(70, 68, 64);
  const introLines = doc.splitTextToSize(
    'Este guia explica de forma clara e objetiva como operar todos os recursos do aplicativo web Menuê em smartphones (iPhone e Android), tablets e computadores, garantindo atendimento impecável e gestão em tempo real.',
    contentWidth - 10
  );
  doc.text(introLines, marginX + 5, cursorY + 14.5);
  cursorY += 32;

  addSectionTitle('01.', 'Acesso Exclusivo e Perfis de Usuário');
  addParagraph(
    'O login no Menuê foi projetado para máxima agilidade à mesa: utiliza exclusivamente o Primeiro Nome, o Último Nome e uma senha livre de 4 dígitos numéricos — sem senhas complexas, sem cadastros longos e sem dependência de redes sociais.'
  );
  addBullet(
    'Perfil Cliente',
    'Permite explorar o cardápio fotográfico, montar a comanda com observações para a cozinha, enviar pedidos para sua mesa, acompanhar o painel público de pedidos ao vivo e acionar o Sino do Garçom.'
  );
  addBullet(
    'Perfil Administrador',
    'Ao se cadastrar escolhendo a opção Administrador, o botão exclusivo "Gestão" é exibido automaticamente na barra superior. Somente administradores visualizam e acessam o Painel de Gerenciamento.'
  );

  addSectionTitle('02.', 'Experiência do Cliente no Cardápio Digital');
  addParagraph(
    'O aplicativo abre diretamente em qualquer navegador móvel ou computador por link público ou QR Code na mesa, sem necessidade de instalação na App Store ou Play Store.'
  );
  addBullet(
    'Navegação e Filtros',
    'O cliente filtra por categorias, busca ingredientes ou seleções do chef, e visualiza fotografias em alta definição com efeitos visuais ao interagir.'
  );
  addBullet(
    'Detalhes e Personalização',
    'Ao tocar em qualquer prato, abrem-se descrição completa, tempo estimado de preparo, sugestão de harmonização do sommelier e campo de observações (como ponto da carne ou restrições).'
  );
  addBullet(
    'Comanda Inteligente',
    'O cliente escolhe o número da mesa, ajusta quantidades, visualiza subtotal com taxa de serviço transparente e envia o pedido diretamente para a cozinha.'
  );

  addSectionTitle('03.', 'Área de Pedidos ao Vivo e Sino do Garçom');
  addBullet(
    'Painel Público de Pedidos',
    'Todos os pedidos realizados aparecem imediatamente na seção "Pedidos ao Vivo", visível para clientes e equipe do salão, exibindo número do pedido, mesa, itens e evolução em tempo real (Recebido, Em Preparo, Pronto para Servir e Entregue).'
  );
  addBullet(
    'Sino de Chamar Garçom',
    'Em um toque, o cliente escolhe sua mesa e o motivo do chamado (atendimento, solicitar conta, sommelier, água/gelo ou talheres). Um aviso sonoro sutil confirma o disparo e notifica a equipe instantaneamente no banco de dados.'
  );

  addSectionTitle('04.', 'Operação do Painel Administrativo (Botão "Gestão")');
  addParagraph(
    'Clique no botão "Gestão" no topo da tela (visível apenas quando logado como Administrador) para controlar todo o restaurante em tempo real com sincronização imediata para todos os celulares conectados:'
  );
  addBullet(
    'Visão Geral e Faturamento',
    'Acompanhe o gráfico de performance de faturamento (diário, semanal, mensal e anual), volume de pedidos ativos, ticket médio e alertas de chamados pendentes.'
  );
  addBullet(
    'Pedidos & Cozinha',
    'Avance o status de cada pedido com um clique (Recebido -> Em Preparo -> Pronto -> Entregue) ou gerencie cancelamentos e limpeza de pedidos concluídos.'
  );
  addBullet(
    'Chamados de Garçom',
    'Visualize todas as mesas que tocaram o sino e marque cada solicitação como "Atendido" assim que o garçom se dirigir à mesa.'
  );
  addBullet(
    'Cardápio e Categorias',
    'Crie novos pratos, ajuste preços instantaneamente, pause itens esgotados sem excluí-los, altere fotografias da galeria ou via link HTTPS, e organize categorias e ordem de exibição.'
  );
  addBullet(
    'Configurações da Casa',
    'Atualize o nome do restaurante, subtítulo, percentual de taxa de serviço, número de mesas disponíveis, horário de funcionamento e informações de Wi-Fi de cortesia.'
  );

  addSectionTitle('05.', 'Boas Práticas de Implantação e Suporte ProboHub');
  addParagraph(
    'Recomenda-se disponibilizar o link público do Menuê em QR Codes elegantes sobre cada mesa do salão e manter um tablet ou computador aberto no Painel "Gestão" na cozinha e na recepção.'
  );
  addParagraph(
    'Deseja sua versão exclusiva com a marca do seu estabelecimento e funcionalidades sob medida? Acesse https://probohubapp.com.br e fale com a equipe ProboHub.'
  );

  return doc;
}

export function downloadManualPdf(settings: RestaurantSettings): void {
  const doc = buildManualDoc(settings);
  const safeName = (settings.brandName || 'Menue')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`${safeName}_Manual_Administrativo.pdf`);
}

export function createManualPdfBlobUrl(settings: RestaurantSettings): string {
  const doc = buildManualDoc(settings);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}
