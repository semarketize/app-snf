// Utility functions for PDF export
// Note: This is a simplified implementation. For production, consider using libraries like jsPDF or pdfmake

export const exportToPDF = async (title: string, content: string, filename: string) => {
  try {
    // Create a simple HTML structure for PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
            }
            h1 {
              color: #2253dd;
              border-bottom: 3px solid #2253dd;
              padding-bottom: 10px;
            }
            h2 {
              color: #3b82f6;
              margin-top: 30px;
            }
            h3 {
              color: #1d4ed8;
            }
            .section {
              margin-bottom: 20px;
              padding: 15px;
              background: #f9fafb;
              border-left: 4px solid #2253dd;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
            }
            th, td {
              padding: 10px;
              border: 1px solid #ddd;
              text-align: left;
            }
            th {
              background: #2253dd;
              color: white;
            }
            .footer {
              margin-top: 50px;
              padding-top: 20px;
              border-top: 2px solid #e5e7eb;
              text-align: center;
              color: #6b7280;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          ${content}
          <div class="footer">
            <p>Gerado por Seu Negócio Famoso</p>
            <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
          </div>
        </body>
      </html>
    `;

    // Create a blob and download
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error('Erro ao exportar PDF:', error);
    return false;
  }
};

export const formatPlanoMarketingForPDF = (nomeEmpresa: string, formData: any, analise: any) => {
  const title = `Plano de Marketing - ${nomeEmpresa}`;
  const filename = `plano-marketing-${nomeEmpresa.replace(/\s/g, '-').toLowerCase()}`;
  
  const plano = formData;
  
  let content = `
    <div class="section">
      <h2>Informações da Empresa</h2>
      <p><strong>Nome:</strong> ${plano.nome_empresa}</p>
      <p><strong>Tipo de Negócio:</strong> ${plano.tipo_negocio}</p>
      <p><strong>Região:</strong> ${plano.regiao_atendimento}</p>
      <p><strong>Porte:</strong> ${plano.porte_empresa}</p>
    </div>
  `;

  if (analise.resumo_publico_alvo) {
    content += `
      <div class="section">
        <h2>Resumo do Público-Alvo</h2>
        <p>${analise.resumo_publico_alvo}</p>
      </div>
    `;
  }

  if (analise.buyer_personas && analise.buyer_personas.length > 0) {
    content += `<div class="section"><h2>Buyer Personas</h2>`;
    analise.buyer_personas.forEach((persona: any) => {
      content += `
        <h3>${persona.nome}</h3>
        <p><strong>Idade:</strong> ${persona.idade} anos</p>
        <p><strong>Ocupação:</strong> ${persona.ocupacao}</p>
        <p><strong>Objetivos:</strong> ${persona.objetivos}</p>
        <p><strong>Desafios:</strong> ${persona.desafios}</p>
        <p><strong>Como Podemos Ajudar:</strong> ${persona.como_ajudamos}</p>
      `;
    });
    content += `</div>`;
  }

  if (analise.matriz_swot) {
    content += `
      <div class="section">
        <h2>Análise SWOT</h2>
        <h3>Forças</h3>
        <ul>${analise.matriz_swot.forcas.map((f: string) => `<li>${f}</li>`).join('')}</ul>
        <h3>Fraquezas</h3>
        <ul>${analise.matriz_swot.fraquezas.map((f: string) => `<li>${f}</li>`).join('')}</ul>
        <h3>Oportunidades</h3>
        <ul>${analise.matriz_swot.oportunidades.map((o: string) => `<li>${o}</li>`).join('')}</ul>
        <h3>Ameaças</h3>
        <ul>${analise.matriz_swot.ameacas.map((a: string) => `<li>${a}</li>`).join('')}</ul>
      </div>
    `;
  }

  if (analise.mix_marketing) {
    content += `
      <div class="section">
        <h2>Mix de Marketing (4Ps)</h2>
        <h3>Produto</h3>
        <p>${analise.mix_marketing.produto}</p>
        <h3>Preço</h3>
        <p>${analise.mix_marketing.preco}</p>
        <h3>Praça</h3>
        <p>${analise.mix_marketing.praca}</p>
        <h3>Promoção</h3>
        <p>${analise.mix_marketing.promocao}</p>
      </div>
    `;
  }

  exportToPDF(title, content, filename);
};

export const formatAvaliacaoInstagramForPDF = (perfil: string, extracted: any, scores: any) => {
  const title = `Avaliação Instagram - @${perfil}`;
  const filename = `avaliacao-${perfil.replace('@', '')}`;
  
  const getStatusText = (nota: number) => {
    if (nota >= 8) return "Excelente";
    if (nota >= 6) return "Bom";
    if (nota >= 4) return "Regular";
    return "Precisa Melhorar";
  };

  const content = `
    <div class="section">
      <h2>Perfil Analisado</h2>
      <p><strong>Usuário:</strong> @${perfil}</p>
      <p><strong>Seguidores:</strong> ${extracted.num_seguidores.toLocaleString()}</p>
      <p><strong>Data da Análise:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
    </div>

    <div class="section">
      <h2>Nota Geral: ${scores.nota_geral}/10</h2>
      <p><strong>Status:</strong> ${getStatusText(scores.nota_geral)}</p>
    </div>

    <div class="section">
      <h2>Análise Detalhada</h2>
      <table>
        <tr>
          <th>Critério</th>
          <th>Pontuação</th>
          <th>Detalhes</th>
        </tr>
        <tr>
          <td>Foto de Perfil</td>
          <td>${scores.foto_perfil}/5</td>
          <td>${extracted.foto_perfil_avaliacao}</td>
        </tr>
        <tr>
          <td>Nome de Usuário</td>
          <td>${scores.nome_usuario}/5</td>
          <td>@${extracted.nome_usuario}</td>
        </tr>
        <tr>
          <td>Biografia</td>
          <td>${scores.biografia}/5</td>
          <td>${extracted.biografia_texto || 'Sem biografia'}</td>
        </tr>
        <tr>
          <td>Seguidores</td>
          <td>${scores.seguidores}/5</td>
          <td>${extracted.num_seguidores.toLocaleString()} seguidores</td>
        </tr>
        <tr>
          <td>Destaques</td>
          <td>${scores.destaques}/5</td>
          <td>${extracted.tem_destaques ? 'Possui destaques' : 'Sem destaques'}</td>
        </tr>
        <tr>
          <td>Contato na Bio</td>
          <td>${scores.contato}/5</td>
          <td>${extracted.tem_contato_visivel ? 'Contato visível' : 'Sem contato visível'}</td>
        </tr>
      </table>
    </div>
  `;

  exportToPDF(title, content, filename);
};

export const formatRoteiroVSEForPDF = (roteiro: any) => {
  const title = roteiro.titulo_impactante;
  const filename = `roteiro-vse-${roteiro.titulo_impactante.replace(/\s/g, '-').toLowerCase()}`;
  
  const content = `
    <div class="section">
      <h2>${roteiro.titulo_impactante}</h2>
      <p><strong>Duração Estimada:</strong> ${roteiro.duracao_estimada}</p>
      <p><strong>Tipo:</strong> VSE</p>
    </div>

    <div class="section">
      <h2>Roteiro Detalhado</h2>
      <table>
        <thead>
          <tr>
            <th>Cena</th>
            <th>Descrição Visual</th>
            <th>Narração/Legenda</th>
          </tr>
        </thead>
        <tbody>
          ${roteiro.roteiro_detalhado?.map((cena: any, index: number) => `
            <tr>
              <td><strong>Cena ${index + 1}</strong></td>
              <td>${cena.cena}</td>
              <td>${cena.narracao}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    ${roteiro.observacoes_edicao ? `
      <div class="section">
        <h2>Observações de Edição</h2>
        <p>${roteiro.observacoes_edicao}</p>
      </div>
    ` : ''}
  `;

  exportToPDF(title, content, filename);
};
