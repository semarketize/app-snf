// Utility functions for CSV export

export const exportToCSV = (data: any[], filename: string = 'export', headers?: string[]) => {
  try {
    if (data.length === 0) {
      throw new Error('Nenhum dado para exportar');
    }

    // Get headers from first object if not provided
    const csvHeaders = headers || Object.keys(data[0]);

    // Create CSV content
    let csvContent = csvHeaders.join(',') + '\n';

    // Add data rows
    data.forEach((row) => {
      const values = csvHeaders.map((header) => {
        const value = row[header];
        // Handle values with commas, quotes, or line breaks
        if (value === null || value === undefined) {
          return '';
        }
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      });
      csvContent += values.join(',') + '\n';
    });

    // Create blob and download
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error('Erro ao exportar CSV:', error);
    return false;
  }
};

export const formatFanometroForCSV = (campanhas: any[]) => {
  const data = campanhas.map((camp) => ({
    'Nome da Campanha': camp.nome_campanha,
    'Data Início': new Date(camp.data_inicio).toLocaleDateString('pt-BR'),
    'Data Término': camp.data_termino ? new Date(camp.data_termino).toLocaleDateString('pt-BR') : 'Em andamento',
    'Investimento': `R$ ${camp.investimento.toFixed(2)}`,
    'Seguidores Antes': camp.seguidores_antes,
    'Seguidores Depois': camp.seguidores_depois,
    'Crescimento': camp.crescimento_total || (camp.seguidores_depois - camp.seguidores_antes),
    'Visitas Antes': camp.visitas_perfil_antes,
    'Visitas Depois': camp.visitas_perfil_depois,
    'Crescimento Visitas': camp.visitas_perfil_depois - camp.visitas_perfil_antes,
    'Alcance': camp.alcance,
    'Impressões': camp.impressoes_totais,
    'Visualizações': camp.visualizacoes_video,
    'Custo por Seguidor': camp.custo_por_seguidor ? `R$ ${camp.custo_por_seguidor.toFixed(2)}` : '-',
    'Custo por Visita': camp.custo_por_visita ? `R$ ${camp.custo_por_visita.toFixed(2)}` : '-',
    'CPM': camp.cpm ? `R$ ${camp.cpm.toFixed(2)}` : '-',
    'Link VSE': camp.link_vse || '-',
  }));

  exportToCSV(data, 'fanometro-campanhas');
};
