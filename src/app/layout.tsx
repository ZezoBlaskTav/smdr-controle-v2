import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

/**
 * CONFIGURAÇÃO DA FONTE PADRÃO
 * O Inter é utilizado para manter a legibilidade em sistemas de gestão.
 */
const fonteInter = Inter({ subsets: ["latin"] });

/**
 * CONFIGURAÇÃO GLOBAL DE METADADOS (SEO E IDENTIDADE VISUAL)
 * Este objeto define as informações que aparecem na guia do navegador e nos motores de busca.
 */
export const metadata: Metadata = {
  // Define o título oficial que aparecerá na aba do navegador
  title: "Controle de Serviços SMDR",

  // Descrição do sistema para identificação do navegador
  description:
    "Sistema de Controle de Atendimento Rural - Secretaria Municipal de Desenvolvimento Rural de Camaquã-RS",

  // Configuração dos ícones da guia (Favicons)
  icons: {
    // Aponta diretamente para o seu arquivo de brasão na pasta public
    icon: "/brasao_agricultura.png",

    // Configurações adicionais para atalhos e dispositivos móveis (Apple)
    shortcut: "/brasao_agricultura.png",
    apple: "/brasao_agricultura.png",
  },
};

/**
 * COMPONENTE DE LAYOUT RAIZ (Root Layout)
 * Este é o componente pai de todas as páginas do seu sistema.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={fonteInter.className}>
        {/* O conteúdo de cada página (children) será renderizado aqui dentro */}
        {children}
      </body>
    </html>
  );
}
