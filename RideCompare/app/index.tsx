// --- DECLARAÇÕES GLOBAIS PARA RESOLVER ERROS DE COMPILAÇÃO DO TYPESCRIPT ---
// Essas variáveis são injetadas automaticamente pela plataforma, mas precisam
// ser declaradas para satisfazer o compilador TypeScript local.
declare const __app_id: string;
declare const __firebase_config: string;
declare const __initial_auth_token: string;

import React, { useState, useEffect, useCallback } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Platform, 
  ActivityIndicator, 
  KeyboardAvoidingView,
  SafeAreaView 
} from 'react-native';
// Certifique-se de que os ícones do Expo estão instalados (ex: expo install @expo/vector-icons)
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

// --- FIREBASE IMPORTS PARA PERSISTÊNCIA DE DADOS (Histórico Recente) ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';


// --- CHAVE API E CONSTANTES ---
// !! AVISO IMPORTANTE: CHAVE API NECESSÁRIA !!
// Esta chave foi fornecida pelo usuário. O erro de REQUEST_DENIED indica que o
// serviço 'Places API' (ou 'Maps API') precisa ser habilitado no console do Google Cloud.
const GOOGLE_MAPS_APIKEY = "AIzaSyCN8-ExVE3o8oABCeBkcyFfrbAyQTG8Qu4"; 

const COLORS = {
  background: '#FAFAFA',       // Fundo Branco Gelo
  primary: '#5A3BFF',          // Roxo Intenso
  highlight: '#FFC107',        // Amarelo Dourado
  textPrimary: '#1a1a1a',      // Preto Quase-Total
  textSecondary: '#6b6b6b',    // Cinza para Labels e Subtítulos
  inputBorder: '#E0E0E0',      // Cinza Claro para bordas
  inputFocus: '#A08FFF',       // Roxo mais claro para efeito de foco
  cardShadow: 'rgba(0, 0, 0, 0.15)', // Sombra sutil
  pinStart: '#4CAF50',         // Verde para o pino de início
  pinEnd: '#F44336',           // Vermelho para o pino de destino
};

// --- CONFIGURAÇÃO E INICIALIZAÇÃO DO FIREBASE (PARA PERSISTÊNCIA) ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
let db: any = null;
let auth: any = null;
let userId: string | null = null;
let firebaseConfig = {};

if (typeof __firebase_config !== 'undefined' && __firebase_config) {
  try {
    firebaseConfig = JSON.parse(__firebase_config);
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    // Log para fins de debug, para saber se a inicialização ocorreu
    console.log("Firebase initialized successfully."); 
  } catch (error) {
    console.error("Firebase failed to initialize or config is invalid:", error);
  }
}

// --- FUNÇÃO AUXILIAR PARA GERAR ID ANÔNIMO (Substitui crypto.randomUUID) ---
const generateAnonymousId = (): string => {
  // Gera um ID simples e razoavelmente único usando timestamp e um número aleatório.
  // Isso garante compatibilidade em todos os ambientes React Native/Expo.
  return 'anon-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};

// --- FUNÇÃO CENTRAL DE AUTENTICAÇÃO E DEFINIÇÃO DE USERID ---
const setupAuth = async (): Promise<void> => {
  // Se 'auth' for null, o Firebase não foi inicializado. Definimos um ID temporário.
  if (!auth) {
    console.log("Firebase Auth not available. Using a random temporary ID.");
    userId = generateAnonymousId(); 
    return;
  }
  
  // Se 'auth' estiver disponível, tentamos o sign-in.
  try {
    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      await signInWithCustomToken(auth, __initial_auth_token);
    } else {
      await signInAnonymously(auth);
    }
    
    // Define o userId com o uid do Firebase ou um ID anônimo se a autenticação falhar
    userId = auth.currentUser?.uid || generateAnonymousId(); 
    console.log("Firebase Auth successful. User ID:", userId);

  } catch (error) {
    console.error("Firebase Auth attempt failed:", error);
    // Em caso de falha de autenticação (token inválido, etc.), garantimos um ID anônimo.
    userId = generateAnonymousId(); 
  }
};

// --- ESTRUTURA DE DADOS RECENTES (Interface) ---
interface RecentAddress {
  id: string;
  description: string;
  timestamp: number;
}

// --- Componente: Histórico de Pesquisas Recentes (Preparado para Firestore) ---
const RecentsList: React.FC<{ onSelect: (address: string) => void }> = ({ onSelect }) => {
  const [recents, setRecents] = useState<RecentAddress[]>([]);
  const [loading, setLoading] = useState(false);

  // Função Mock para o Histórico (Substituirá o código Firestore real)
  const fetchMockRecents = useCallback(() => {
    setLoading(true);
    // Dados simulados para que a UI de Recentes apareça imediatamente
    const mockData: RecentAddress[] = [
      { id: '1', description: "Casa: Rua da Programação, 404", timestamp: Date.now() - 100000 },
      { id: '2', description: "Trabalho: Av. Eng. Luís Carlos Berrini", timestamp: Date.now() - 200000 },
    ];

    // Aqui, em um app real, faríamos a consulta Firestore:
    // const recentsCollection = collection(db, 'artifacts', appId, 'users', userId, 'recents');
    // const q = query(recentsCollection, orderBy('timestamp', 'desc'), limit(5));
    // onSnapshot(q, (snapshot) => { ... });

    setTimeout(() => {
      setRecents(mockData);
      setLoading(false);
    }, 500);
  }, []);

  useEffect(() => {
    // Certificamos que o userId está definido antes de qualquer operação Firestore real
    if (userId) {
        fetchMockRecents();
    }
  }, [fetchMockRecents]);

  if (loading) return <ActivityIndicator size="small" color={COLORS.primary} />;
  if (recents.length === 0) return null;

  return (
    <View style={recentsStyles.container}>
      <Text style={recentsStyles.title}>Endereços Recentes</Text>
      {recents.map((item) => (
        <TouchableOpacity 
          key={item.id} 
          style={recentsStyles.item}
          onPress={() => onSelect(item.description)}
        >
          <Ionicons name="time-outline" size={20} color={COLORS.textSecondary} style={recentsStyles.icon} />
          <View style={{ flex: 1 }}>
              <Text style={recentsStyles.descriptionText} numberOfLines={1}>{item.description}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// --- Componente: Input de Endereço (Busca Real e UX Melhorada) ---
const GooglePlacesInput: React.FC<{
  placeholder: string;
  iconName: string; 
  value: string;
  onChangeText: (text: string) => void;
  onSelectAddress: (address: string) => void;
  isOrigin: boolean;
  pinColor: string;
}> = ({ placeholder, iconName, value, onChangeText, onSelectAddress, isOrigin, pinColor }) => {
  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState(value);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Variável para desabilitar a busca se a chave API estiver faltando
  const isSearchEnabled = GOOGLE_MAPS_APIKEY.length > 0;

  // Atualiza o displayValue quando o valor da prop muda (ex: GPS ou seleção)
  useEffect(() => {
    setDisplayValue(value);
  }, [value]);
  
  // Função para fazer a busca real na API do Google
  const fetchSuggestions = useCallback(async (text: string) => {
    if (!isSearchEnabled) {
        console.error("ERRO: A busca de endereço está desabilitada. Por favor, insira sua GOOGLE_MAPS_APIKEY.");
        setSuggestions([{ id: 'api_key_missing', description: "ERRO: Insira sua GOOGLE_MAPS_APIKEY para buscar." }]);
        setIsSearching(false);
        return;
    }

    if (text.length < 3) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    // Este é o endpoint padrão da Places Autocomplete API.
    // O erro 'REQUEST_DENIED' significa que o usuário precisa habilitar
    // a 'Places API' no Google Cloud Console.
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?key=${GOOGLE_MAPS_APIKEY}&language=pt-BR&input=${encodeURIComponent(text)}`;
    
    try {
      // Implementação de Backoff Exponencial para a chamada de API
      const MAX_RETRIES = 3;
      for (let i = 0; i < MAX_RETRIES; i++) {
        const response = await fetch(url);
        if (response.status === 200) {
            const data = await response.json();
            if (data.status === 'OK') {
                setSuggestions(data.predictions.map((p: any) => ({
                    id: p.place_id,
                    description: p.description,
                })).slice(0, 5));
            } else {
                console.error("Google Places API Error:", data.status, data.error_message);
                // Em caso de erro API (ex: INVALID_REQUEST), não há retry
                setSuggestions([{ id: 'error', description: `Erro na busca: ${data.status} (Verifique Places API)` }]);
            }
            break; // Sai do loop se for sucesso ou erro API
        } else if (i < MAX_RETRIES - 1) {
            // Retry se for erro de rede/servidor (ex: 500)
            const delay = Math.pow(2, i) * 1000;
            await new Promise(resolve => setTimeout(resolve, delay));
        } else {
            // Última tentativa falhou
            setSuggestions([{ id: 'network_error', description: "Erro de rede. Tente novamente." }]);
        }
      }
    } catch (error) {
      console.error("Network Error:", error);
      setSuggestions([{ id: 'network_error', description: "Erro de rede. Verifique sua conexão." }]);
    } finally {
      setIsSearching(false);
    }
  }, [isSearchEnabled]);

  const handleSelect = (suggestion: { description: string, id: string }) => {
    if (suggestion.id === 'api_key_missing' || suggestion.id === 'network_error' || suggestion.id === 'error') {
        setSuggestions([]); // Não seleciona mensagens de erro
        return;
    }
    // CORREÇÃO: Atualiza o estado local (`displayValue`) imediatamente com a descrição completa
    // para garantir que o TextInput reflita o endereço completo no momento do clique.
    setDisplayValue(suggestion.description); 

    onSelectAddress(suggestion.description); 
    setSuggestions([]);
    setIsFocused(false);
  };

  const handleClear = () => {
    onSelectAddress('');
    setSuggestions([]);
  };

  const handleChange = (text: string) => {
    setDisplayValue(text);
    onChangeText(text); // Atualiza o estado pai
    if (isFocused && isSearchEnabled) { // Só busca se focado E habilitado
        fetchSuggestions(text); 
    } else if (isFocused && !isSearchEnabled) {
        // Exibe a mensagem de erro da API se estiver digitando e a busca estiver desabilitada
        setSuggestions([{ id: 'api_key_missing', description: "ERRO: Insira sua GOOGLE_MAPS_APIKEY para buscar." }]);
    } else {
        setSuggestions([]);
    }
  };

  const handleGPSPress = () => {
    // Simula a obtenção de endereço via GPS (que seria assíncrono no mundo real)
    onSelectAddress("Localização Atual (GPS) - Simulação");
    setIsFocused(false);
    setSuggestions([]);
  };

  return (
    <View style={inputStyles.inputOuterContainer}>
      <View style={inputStyles.flowPinContainer}>
        {/* Ícone de Ponto de Fluxo (Círculo ou Quadrado) */}
        <View style={[inputStyles.flowPin, { backgroundColor: pinColor }]} />
        
        {/* Linha Vertical (Apenas para a Origem) */}
        {isOrigin && <View style={inputStyles.flowLine} />}
      </View>

      <View style={inputStyles.inputContentWrapper}>
        <View style={[
          inputStyles.inputWrapper,
          { 
            borderColor: isFocused ? COLORS.primary : COLORS.inputBorder,
            borderWidth: isFocused ? 2 : 1,
          }
        ]}>
          <TextInput
            style={inputStyles.input}
            placeholder={placeholder}
            placeholderTextColor={COLORS.textSecondary}
            value={displayValue}
            onChangeText={handleChange}
            onFocus={() => {
                setIsFocused(true);
                // Busca inicial ao focar, se já houver texto E busca habilitada
                if (displayValue.length > 3 && isSearchEnabled) {
                    fetchSuggestions(displayValue);
                } else if (!isSearchEnabled) {
                     setSuggestions([{ id: 'api_key_missing', description: "ERRO: Insira sua GOOGLE_MAPS_APIKEY para buscar." }]);
                }
            }}
            onBlur={() => {
               // Delay para permitir o clique na sugestão
               setTimeout(() => setIsFocused(false), 200); 
            }}
          />

          {/* Icones de Ação (X, GPS ou Loading) */}
          {displayValue.length > 0 ? (
            <TouchableOpacity onPress={handleClear} style={inputStyles.actionButton}>
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ) : isOrigin && !isSearching ? (
            <TouchableOpacity onPress={handleGPSPress} style={inputStyles.actionButton}>
              <Ionicons name="navigate-circle-sharp" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          ) : isSearching ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={inputStyles.actionButton} />
          ) : null}

        </View>

        {/* Lista de Sugestões do Autocomplete */}
        {isFocused && suggestions.length > 0 && (
          <View style={inputStyles.suggestionsList}>
            {suggestions.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                style={inputStyles.suggestionItem}
                onPress={() => handleSelect(item)}
                activeOpacity={0.8}
              >
                {item.id === 'api_key_missing' || item.id === 'error' ? (
                    <MaterialCommunityIcons name="alert-circle-outline" size={16} color={COLORS.pinEnd} style={{ marginRight: 8 }} />
                ) : (
                    <Feather name="map-pin" size={16} color={COLORS.textSecondary} style={{ marginRight: 8 }} />
                )}
                <Text style={[inputStyles.suggestionText, (item.id === 'api_key_missing' || item.id === 'error') && {color: COLORS.pinEnd, fontWeight: 'bold'}]}>
                    {item.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

// --- COMPONENTE PRINCIPAL (index.tsx) ---
const HomeScreen = () => {
  const [origem, setOrigem] = useState('');
  const [destino, setDestino] = useState('');
  const [loadingApp, setLoadingApp] = useState(true); // Controla o carregamento inicial (Auth/GPS)

  // 1. Efeito para Inicialização (Auth, GPS)
  useEffect(() => {
    const initializeApp = async () => {
        // setupAuth define 'userId' de forma segura
        await setupAuth(); 
        
        // Simula a obtenção de localização após o Auth/Init
        setTimeout(() => {
            // Assume que o GPS preencheu a origem
            setOrigem("Localização Atual (GPS) - Toque para Buscar"); 
            setLoadingApp(false);
        }, 2000); 
    };

    initializeApp();
  }, []); // Executa apenas uma vez

  const handleSearch = () => {
    if (!origem || !destino || origem.includes('Toque para Buscar')) {
      // Usando console.log em vez de alert() para evitar problemas em iframes
      console.log("Por favor, preencha endereços válidos para Origem e Destino.");
      return;
    }
    
    // Lógica para salvar a busca no Firestore (futura implementação)
    // saveSearch(origem, destino, userId);

    console.log(`Busca Iniciada! Origem: ${origem}, Destino: ${destino}`);
    console.log("✅ Redirecionando para a tela de Resultados de Comparação...");
  };

  if (loadingApp) {
    return (
        <SafeAreaView style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Iniciando o RideCompare...</Text>
            {/* Exibindo o userId (se definido) para fins de debug */}
            {userId && <Text style={{fontSize: 10, color: COLORS.textSecondary, marginTop: 5}}>ID: {userId}</Text>}
        </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>
            
                {/* --- CABEÇALHO COM ÍCONES E FONTES MODERNAS --- */}
                <View style={styles.header}>
                    <View style={styles.headerIconRow}>
                        <MaterialCommunityIcons name="car-select" size={32} color={COLORS.primary} style={styles.headerIcon} />
                        <MaterialCommunityIcons name="currency-usd" size={32} color={COLORS.highlight} style={styles.headerIcon} />
                        <MaterialCommunityIcons name="speedometer" size={32} color={COLORS.primary} style={styles.headerIcon} />
                    </View>
                    <Text style={styles.title}>SUA VIAGEM, SEUS PREÇOS</Text>
                    <Text style={styles.subtitle}>
                        Compare instantaneamente e escolha o melhor para você.
                    </Text>
                </View>
                
                {/* --- CARD DE BUSCA (com sombra e arredondamento) --- */}
                <View style={styles.searchCard}>
                    
                    {/* INPUT DE ORIGEM */}
                    <GooglePlacesInput
                        placeholder="Origem (Sua Localização Atual)"
                        iconName="map-pin"
                        value={origem}
                        onChangeText={setOrigem}
                        onSelectAddress={setOrigem}
                        isOrigin={true}
                        pinColor={COLORS.pinStart}
                    />
                    
                    {/* INPUT DE DESTINO */}
                    <GooglePlacesInput
                        placeholder="Para onde você vai?"
                        iconName="flag" 
                        value={destino}
                        onChangeText={setDestino}
                        onSelectAddress={setDestino}
                        isOrigin={false}
                        pinColor={COLORS.pinEnd}
                    />
                    
                    {/* BOTÃO PRINCIPAL: BUSCAR CORRIDAS */}
                    <TouchableOpacity 
                        style={styles.searchButton}
                        onPress={handleSearch}
                        activeOpacity={0.8}
                        disabled={!origem || !destino || origem.includes('Toque para Buscar')}
                    >
                        <MaterialCommunityIcons name="car-sports" size={24} color="#FFF" style={{ marginRight: 10 }} />
                        <Text style={styles.searchButtonText}>Buscar e Comparar</Text>
                    </TouchableOpacity>
                </View>

                {/* --- HISTÓRICO DE PESQUISAS RECENTES --- */}
                <RecentsList onSelect={(address) => setDestino(address)} />

            </ScrollView>
        </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

// --- ESTILOS DE COMPONENTES DE INPUT ---
const inputStyles = StyleSheet.create({
    inputOuterContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 10,
        zIndex: 10, // Garante que a lista de sugestões apareça corretamente
    },
    flowPinContainer: {
        width: 30, // Largura para os pinos e linha
        alignItems: 'center',
        paddingTop: 15,
    },
    flowPin: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginBottom: 5, // Espaço entre o pino e a linha
    },
    flowLine: {
        width: 2,
        flex: 1,
        backgroundColor: COLORS.inputBorder,
        borderStyle: 'dashed',
        marginBottom: -10,
        opacity: 0.5,
    },
    inputContentWrapper: {
        flex: 1,
        paddingBottom: 20, // Espaço para a lista de sugestões
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.background,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: Platform.OS === 'ios' ? 10 : 0, // Ajuste para Android
        height: 50,
        // Borda de foco manipulada por JS
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: COLORS.textPrimary,
        fontFamily: 'System', // Fonte moderna
    },
    actionButton: {
        padding: 5,
        marginLeft: 8,
    },
    // Sugestões
    suggestionsList: {
        position: 'absolute',
        top: 50, 
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.inputBorder,
        zIndex: 100, // Máxima prioridade para a lista
        overflow: 'hidden',
        ...Platform.select({
          ios: {
            shadowColor: COLORS.cardShadow,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 5,
          },
          android: {
            elevation: 5,
          },
        }),
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
    },
    suggestionText: {
        fontSize: 14,
        color: COLORS.textPrimary,
        flexShrink: 1,
    },
});

// --- ESTILOS DE COMPONENTES RECENTES ---
const recentsStyles = StyleSheet.create({
    container: {
        width: '100%',
        marginTop: 20,
        padding: 15,
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        ...Platform.select({
          ios: {
            shadowColor: COLORS.cardShadow,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 5,
          },
          android: {
            elevation: 4,
          },
        }),
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.textPrimary,
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.inputBorder,
        paddingBottom: 5,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
    },
    icon: {
        marginRight: 10,
    },
    descriptionText: {
        fontSize: 14,
        color: COLORS.textSecondary,
    }
});

// --- ESTILOS GERAIS DA TELA ---
const styles = StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.primary,
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: 80, // Mova os campos para baixo
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  headerIconRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  headerIcon: {
    marginHorizontal: 10,
  },
  title: {
    fontSize: 32, // Aumenta a fonte
    fontWeight: '900', // Fonte mais ousada
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 5,
    fontFamily: 'System', // Fonte moderna
    letterSpacing: 1, // Espaçamento para o visual de título
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  searchCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 30,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.cardShadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 25,
    ...Platform.select({
        ios: {
            shadowColor: COLORS.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
        },
        android: {
            elevation: 8,
        },
    }),
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'System',
  },
});

export default HomeScreen;
