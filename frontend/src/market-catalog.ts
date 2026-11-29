// Local identities only; prices and histories belong to the official widgets.
// Market-cap selection and Ibovespa membership are documented in docs/market.md.
export interface StockIdentity { symbol: string; name: string; sector: string; tradingView: string }
export const stocks: StockIdentity[] = [
  {
    "symbol": "ITUB4",
    "name": "Itaú Unibanco",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:ITUB4"
  },
  {
    "symbol": "BBAS3",
    "name": "Banco do Brasil",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BBAS3"
  },
  {
    "symbol": "BBDC3",
    "name": "Bradesco",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BBDC3"
  },
  {
    "symbol": "BPAC3",
    "name": "BTG Pactual",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BPAC3"
  },
  {
    "symbol": "SANB3",
    "name": "Santander Brasil",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:SANB3"
  },
  {
    "symbol": "B3SA3",
    "name": "B3",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:B3SA3"
  },
  {
    "symbol": "BBSE3",
    "name": "BB Seguridade",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BBSE3"
  },
  {
    "symbol": "CXSE3",
    "name": "Caixa Seguridade",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:CXSE3"
  },
  {
    "symbol": "AXIA3",
    "name": "AXIA Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:AXIA3"
  },
  {
    "symbol": "CPFE3",
    "name": "CPFL Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CPFE3"
  },
  {
    "symbol": "CPLE3",
    "name": "Copel",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CPLE3"
  },
  {
    "symbol": "EQTL3",
    "name": "Equatorial",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:EQTL3"
  },
  {
    "symbol": "EGIE3",
    "name": "Engie Brasil",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:EGIE3"
  },
  {
    "symbol": "CMIG3",
    "name": "Cemig",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CMIG3"
  },
  {
    "symbol": "PETR4",
    "name": "Petrobras",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:PETR4"
  },
  {
    "symbol": "PRIO3",
    "name": "PRIO",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:PRIO3"
  },
  {
    "symbol": "BRAV3",
    "name": "Brava Energia",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:BRAV3"
  },
  {
    "symbol": "VBBR3",
    "name": "Vibra Energia",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:VBBR3"
  },
  {
    "symbol": "UGPA3",
    "name": "Ultrapar",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:UGPA3"
  },
  {
    "symbol": "VALE3",
    "name": "Vale",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:VALE3"
  },
  {
    "symbol": "GGBR3",
    "name": "Gerdau",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:GGBR3"
  },
  {
    "symbol": "CMIN3",
    "name": "CSN Mineração",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:CMIN3"
  },
  {
    "symbol": "CSNA3",
    "name": "CSN",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:CSNA3"
  },
  {
    "symbol": "MGLU3",
    "name": "Magazine Luiza",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:MGLU3"
  },
  {
    "symbol": "ABEV3",
    "name": "Ambev",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:ABEV3"
  },
  {
    "symbol": "LREN3",
    "name": "Lojas Renner",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:LREN3"
  },
  {
    "symbol": "ASAI3",
    "name": "Assaí",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:ASAI3"
  },
  {
    "symbol": "CEAB3",
    "name": "C&A",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:CEAB3"
  },
  {
    "symbol": "RDOR3",
    "name": "Rede D’Or",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:RDOR3"
  },
  {
    "symbol": "FLRY3",
    "name": "Fleury",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:FLRY3"
  },
  {
    "symbol": "HYPE3",
    "name": "Hypera",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:HYPE3"
  },
  {
    "symbol": "DASA3",
    "name": "Dasa",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:DASA3"
  },
  {
    "symbol": "WEGE3",
    "name": "WEG",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:WEGE3"
  },
  {
    "symbol": "EMBJ3",
    "name": "Embraer",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:EMBJ3"
  },
  {
    "symbol": "DXCO3",
    "name": "Dexco",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:DXCO3"
  },
  {
    "symbol": "TOTS3",
    "name": "TOTVS",
    "sector": "Tecnologia",
    "tradingView": "BMFBOVESPA:TOTS3"
  },
  {
    "symbol": "BMOB3",
    "name": "Bemobi",
    "sector": "Tecnologia",
    "tradingView": "BMFBOVESPA:BMOB3"
  },
  {
    "symbol": "ALLD3",
    "name": "Allied",
    "sector": "Tecnologia",
    "tradingView": "BMFBOVESPA:ALLD3"
  },
  {
    "symbol": "VIVT3",
    "name": "Telefônica Brasil",
    "sector": "Telecomunicações",
    "tradingView": "BMFBOVESPA:VIVT3"
  },
  {
    "symbol": "TIMS3",
    "name": "TIM",
    "sector": "Telecomunicações",
    "tradingView": "BMFBOVESPA:TIMS3"
  },
  {
    "symbol": "BRST3",
    "name": "Brisanet",
    "sector": "Telecomunicações",
    "tradingView": "BMFBOVESPA:BRST3"
  },
  {
    "symbol": "CURY3",
    "name": "Cury",
    "sector": "Construção civil",
    "tradingView": "BMFBOVESPA:CURY3"
  },
  {
    "symbol": "CYRE3",
    "name": "Cyrela",
    "sector": "Construção civil",
    "tradingView": "BMFBOVESPA:CYRE3"
  },
  {
    "symbol": "DIRR3",
    "name": "Direcional",
    "sector": "Construção civil",
    "tradingView": "BMFBOVESPA:DIRR3"
  },
  {
    "symbol": "RAIL3",
    "name": "Rumo",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:RAIL3"
  },
  {
    "symbol": "MOTV3",
    "name": "Motiva",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:MOTV3"
  },
  {
    "symbol": "RENT3",
    "name": "Localiza",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:RENT3"
  },
  {
    "symbol": "SUZB3",
    "name": "Suzano",
    "sector": "Papel e celulose",
    "tradingView": "BMFBOVESPA:SUZB3"
  },
  {
    "symbol": "KLBN3",
    "name": "Klabin",
    "sector": "Papel e celulose",
    "tradingView": "BMFBOVESPA:KLBN3"
  },
  {
    "symbol": "SBSP3",
    "name": "Sabesp",
    "sector": "Saneamento",
    "tradingView": "BMFBOVESPA:SBSP3"
  },
  {
    "symbol": "CSMG3",
    "name": "Copasa",
    "sector": "Saneamento",
    "tradingView": "BMFBOVESPA:CSMG3"
  },
  {
    "symbol": "SAPR3",
    "name": "Sanepar",
    "sector": "Saneamento",
    "tradingView": "BMFBOVESPA:SAPR3"
  },
  {
    "symbol": "RAPT4",
    "name": "Randoncorp",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:RAPT4"
  },
  {
    "symbol": "POMO4",
    "name": "Marcopolo",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:POMO4"
  },
  {
    "symbol": "FRAS3",
    "name": "Frasle Mobility",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:FRAS3"
  },
  {
    "symbol": "LEVE3",
    "name": "Mahle Metal Leve",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:LEVE3"
  },
  {
    "symbol": "ROMI3",
    "name": "Romi",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:ROMI3"
  },
  {
    "symbol": "KEPL3",
    "name": "Kepler Weber",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:KEPL3"
  },
  {
    "symbol": "VULC3",
    "name": "Vulcabras",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:VULC3"
  },
  {
    "symbol": "GRND3",
    "name": "Grendene",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:GRND3"
  },
  {
    "symbol": "MDIA3",
    "name": "M. Dias Branco",
    "sector": "Agro e alimentos",
    "tradingView": "BMFBOVESPA:MDIA3"
  },
  {
    "symbol": "SLCE3",
    "name": "SLC Agrícola",
    "sector": "Agro e alimentos",
    "tradingView": "BMFBOVESPA:SLCE3"
  },
  {
    "symbol": "TEND3",
    "name": "Tenda",
    "sector": "Construção civil",
    "tradingView": "BMFBOVESPA:TEND3"
  },
  {
    "symbol": "MRVE3",
    "name": "MRV",
    "sector": "Construção civil",
    "tradingView": "BMFBOVESPA:MRVE3"
  },
  {
    "symbol": "EZTC3",
    "name": "EZTEC",
    "sector": "Construção civil",
    "tradingView": "BMFBOVESPA:EZTC3"
  },
  {
    "symbol": "ITSA3",
    "name": "Itaúsa",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:ITSA3"
  },
  {
    "symbol": "ENEV3",
    "name": "Eneva",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ENEV3"
  },
  {
    "symbol": "SAUD3",
    "name": "Bradsaúde",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:SAUD3"
  },
  {
    "symbol": "RADL3",
    "name": "Raia Drogasil",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:RADL3"
  },
  {
    "symbol": "ENGI11",
    "name": "Energisa",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ENGI11"
  },
  {
    "symbol": "PSSA3",
    "name": "Porto Seguro",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:PSSA3"
  },
  {
    "symbol": "MBRF3",
    "name": "MBRF Global Foods",
    "sector": "Agro e alimentos",
    "tradingView": "BMFBOVESPA:MBRF3"
  },
  {
    "symbol": "CEGR3",
    "name": "Companhia Distribuidora de Gás do Rio de Janeiro",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CEGR3"
  },
  {
    "symbol": "ISAE3",
    "name": "ISA Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ISAE3"
  },
  {
    "symbol": "PASS3",
    "name": "Compass Gás e Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:PASS3"
  },
  {
    "symbol": "CSAN3",
    "name": "Cosan",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:CSAN3"
  },
  {
    "symbol": "CGAS3",
    "name": "Comgás",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CGAS3"
  },
  {
    "symbol": "GOAU3",
    "name": "Metalúrgica Gerdau",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:GOAU3"
  },
  {
    "symbol": "MULT3",
    "name": "Multiplan",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:MULT3"
  },
  {
    "symbol": "TAEE11",
    "name": "Taesa",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:TAEE11"
  },
  {
    "symbol": "ALOS3",
    "name": "Allos",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:ALOS3"
  },
  {
    "symbol": "AURE3",
    "name": "Auren Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:AURE3"
  },
  {
    "symbol": "REDE3",
    "name": "Rede Energia Participações",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:REDE3"
  },
  {
    "symbol": "SMFT3",
    "name": "Smart Fit",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:SMFT3"
  },
  {
    "symbol": "ALUP11",
    "name": "Alupar",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ALUP11"
  },
  {
    "symbol": "CEEB3",
    "name": "Coelba",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CEEB3"
  },
  {
    "symbol": "EQPA3",
    "name": "Equatorial Pará",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:EQPA3"
  },
  {
    "symbol": "ORVR3",
    "name": "Orizon",
    "sector": "Saneamento",
    "tradingView": "BMFBOVESPA:ORVR3"
  },
  {
    "symbol": "BNBR3",
    "name": "Banco do Nordeste",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BNBR3"
  },
  {
    "symbol": "GMAT3",
    "name": "Grupo Mateus",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:GMAT3"
  },
  {
    "symbol": "TFCO4",
    "name": "Track & Field",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:TFCO4"
  },
  {
    "symbol": "GGPS3",
    "name": "GPS",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:GGPS3"
  },
  {
    "symbol": "ALPA3",
    "name": "Alpargatas",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:ALPA3"
  },
  {
    "symbol": "CBAV3",
    "name": "CBA",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:CBAV3"
  },
  {
    "symbol": "NATU3",
    "name": "Natura",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:NATU3"
  },
  {
    "symbol": "JHSF3",
    "name": "JHSF",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:JHSF3"
  },
  {
    "symbol": "EKTR4",
    "name": "Elektro Redes",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:EKTR4"
  },
  {
    "symbol": "IGTI11",
    "name": "Iguatemi",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:IGTI11"
  },
  {
    "symbol": "ABCB4",
    "name": "ABC Brasil",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:ABCB4"
  },
  {
    "symbol": "CLSC3",
    "name": "Celesc",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CLSC3"
  },
  {
    "symbol": "BRAP3",
    "name": "Bradespar",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:BRAP3"
  },
  {
    "symbol": "USIM3",
    "name": "Usiminas",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:USIM3"
  },
  {
    "symbol": "BMEB3",
    "name": "Banco Mercantil do Brasil",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BMEB3"
  },
  {
    "symbol": "BRSR3",
    "name": "Banrisul",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BRSR3"
  },
  {
    "symbol": "TTEN3",
    "name": "3tentos",
    "sector": "Agro e alimentos",
    "tradingView": "BMFBOVESPA:TTEN3"
  },
  {
    "symbol": "UNIP3",
    "name": "Unipar",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:UNIP3"
  },
  {
    "symbol": "ENMT3",
    "name": "Energisa Mato Grosso",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ENMT3"
  },
  {
    "symbol": "SMTO3",
    "name": "São Martinho",
    "sector": "Agro e alimentos",
    "tradingView": "BMFBOVESPA:SMTO3"
  },
  {
    "symbol": "IRBR3",
    "name": "IRB-Brasil",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:IRBR3"
  },
  {
    "symbol": "ECOR3",
    "name": "EcoRodovias",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:ECOR3"
  },
  {
    "symbol": "INTB3",
    "name": "Intelbras",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:INTB3"
  },
  {
    "symbol": "HBSA3",
    "name": "Hidrovias do Brasil",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:HBSA3"
  },
  {
    "symbol": "SHUL3",
    "name": "Schulz",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:SHUL3"
  },
  {
    "symbol": "LIGT3",
    "name": "Light",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:LIGT3"
  },
  {
    "symbol": "AZUL3",
    "name": "Azul",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:AZUL3"
  },
  {
    "symbol": "POMO3",
    "name": "Marcopolo",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:POMO3"
  },
  {
    "symbol": "WHRL3",
    "name": "Whirlpool",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:WHRL3"
  },
  {
    "symbol": "OPCT3",
    "name": "OceanPact",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:OPCT3"
  },
  {
    "symbol": "SIMH3",
    "name": "Simpar",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:SIMH3"
  },
  {
    "symbol": "AUAU3",
    "name": "Petz Cobasi",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:AUAU3"
  },
  {
    "symbol": "VIVA3",
    "name": "Vivara",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:VIVA3"
  },
  {
    "symbol": "MILS3",
    "name": "Mills",
    "sector": "Indústria",
    "tradingView": "BMFBOVESPA:MILS3"
  },
  {
    "symbol": "COGN3",
    "name": "Cogna",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:COGN3"
  },
  {
    "symbol": "VAMO3",
    "name": "Vamos",
    "sector": "Transportes e logística",
    "tradingView": "BMFBOVESPA:VAMO3"
  },
  {
    "symbol": "BEEF3",
    "name": "Minerva",
    "sector": "Agro e alimentos",
    "tradingView": "BMFBOVESPA:BEEF3"
  },
  {
    "symbol": "AZZA3",
    "name": "Azzas 2154",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:AZZA3"
  },
  {
    "symbol": "CBEE3",
    "name": "Ampla Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CBEE3"
  },
  {
    "symbol": "BAZA3",
    "name": "Banco da Amazônia",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BAZA3"
  },
  {
    "symbol": "BMGB4",
    "name": "Banco BMG",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BMGB4"
  },
  {
    "symbol": "HAPV3",
    "name": "Hapvida",
    "sector": "Saúde",
    "tradingView": "BMFBOVESPA:HAPV3"
  },
  {
    "symbol": "RIAA3",
    "name": "Lojas Riachuelo",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:RIAA3"
  },
  {
    "symbol": "CASN4",
    "name": "Casan",
    "sector": "Saneamento",
    "tradingView": "BMFBOVESPA:CASN4"
  },
  {
    "symbol": "BEES3",
    "name": "Banestes",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BEES3"
  },
  {
    "symbol": "PETR3",
    "name": "Petrobras",
    "sector": "Petróleo e combustíveis",
    "tradingView": "BMFBOVESPA:PETR3"
  },
  {
    "symbol": "ITUB3",
    "name": "Itaú Unibanco",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:ITUB3"
  },
  {
    "symbol": "BPAC11",
    "name": "BTG Pactual",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BPAC11"
  },
  {
    "symbol": "SANB11",
    "name": "Santander Brasil",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:SANB11"
  },
  {
    "symbol": "KLBN11",
    "name": "Klabin",
    "sector": "Papel e celulose",
    "tradingView": "BMFBOVESPA:KLBN11"
  },
  {
    "symbol": "SAPR11",
    "name": "Sanepar",
    "sector": "Saneamento",
    "tradingView": "BMFBOVESPA:SAPR11"
  },
  {
    "symbol": "CLSC4",
    "name": "Celesc",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CLSC4"
  },
  {
    "symbol": "USIM5",
    "name": "Usiminas",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:USIM5"
  },
  {
    "symbol": "ENMT4",
    "name": "Energisa Mato Grosso",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ENMT4"
  },
  {
    "symbol": "BBDC4",
    "name": "Bradesco",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:BBDC4"
  },
  {
    "symbol": "BRAP4",
    "name": "Bradespar",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:BRAP4"
  },
  {
    "symbol": "CMIG4",
    "name": "Cemig",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:CMIG4"
  },
  {
    "symbol": "GGBR4",
    "name": "Gerdau",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:GGBR4"
  },
  {
    "symbol": "GOAU4",
    "name": "Metalúrgica Gerdau",
    "sector": "Mineração e siderurgia",
    "tradingView": "BMFBOVESPA:GOAU4"
  },
  {
    "symbol": "ISAE4",
    "name": "ISA Energia",
    "sector": "Energia elétrica",
    "tradingView": "BMFBOVESPA:ISAE4"
  },
  {
    "symbol": "ITSA4",
    "name": "Itaúsa",
    "sector": "Bancos e serviços financeiros",
    "tradingView": "BMFBOVESPA:ITSA4"
  },
  {
    "symbol": "YDUQ3",
    "name": "Yduqs",
    "sector": "Varejo e consumo",
    "tradingView": "BMFBOVESPA:YDUQ3"
  }
];
export const featuredStocks = ['ITUB4', 'PETR4', 'VALE3', 'MGLU3'].map(symbol => stocks.find(stock => stock.symbol === symbol)!);
export const sectors = [...new Set(stocks.map(stock => stock.sector))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
export const normalizeSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
export const findStock = (value: string) => stocks.find(stock => stock.symbol === normalizeSearch(value));
export const searchStocks = (value: string, sector = '', order: 'symbol' | 'name' = 'symbol') => stocks
  .filter(stock => (!sector || stock.sector === sector) && normalizeSearch(`${stock.symbol} ${stock.name}`).includes(normalizeSearch(value)))
  .sort((a, b) => a[order].localeCompare(b[order], 'pt-BR') || a.symbol.localeCompare(b.symbol));
