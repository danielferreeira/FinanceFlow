import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '@/react-app/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isPending } = useAuth();
  const [status, setStatus] = useState('Processando autenticação...');

  useEffect(() => {
    console.log('=== AUTH CALLBACK PAGE INICIADA ===');
    console.log('URL:', window.location.href);
    console.log('Search params:', Object.fromEntries(searchParams));
    
    const processCallback = async () => {
      const code = searchParams.get('code');
      const error = searchParams.get('error');
      
      console.log('Código na URL:', code ? 'SIM' : 'NÃO');
      console.log('Erro na URL:', error || 'NÃO');

      if (error) {
        console.log('Erro detectado:', error);
        setStatus(`Erro: ${error}`);
        setTimeout(() => {
          navigate(`/?error=${error}`);
        }, 2000);
        return;
      }

      if (!code) {
        console.log('ERRO: Nenhum código encontrado na URL');
        setStatus('Código de autorização não encontrado');
        setTimeout(() => {
          navigate('/?error=no_code');
        }, 2000);
        return;
      }
      
      console.log('Código encontrado, aguardando processamento do backend...');

      // The backend should have already processed the callback
      // Wait a moment for the session to be set, then check auth
      setStatus('Verificando autenticação...');
      
      // Wait for auth check to complete
      let attempts = 0;
      const checkAuth = setInterval(async () => {
        attempts++;
        console.log(`Tentativa ${attempts} de verificar autenticação...`);
        
        try {
          const response = await fetch('/api/users/me', {
            credentials: 'include',
          });
          
          console.log(`Resposta /api/users/me - Status: ${response.status}`);
          
          if (response.ok) {
            const userData = await response.json();
            console.log('Usuário autenticado:', userData);
            clearInterval(checkAuth);
            setStatus('Autenticação bem-sucedida!');
            setTimeout(() => {
              navigate('/dashboard');
            }, 500);
          } else {
            const errorText = await response.text();
            console.log(`Falha na autenticação (tentativa ${attempts}):`, errorText);
            
            if (attempts >= 10) {
              clearInterval(checkAuth);
              console.log('Timeout após 10 tentativas');
              setStatus('Timeout ao verificar autenticação');
              setTimeout(() => {
                navigate('/?error=auth_timeout');
              }, 2000);
            }
          }
        } catch (err) {
          console.error(`Erro na tentativa ${attempts}:`, err);
          if (attempts >= 10) {
            clearInterval(checkAuth);
            setStatus('Erro ao verificar autenticação');
            setTimeout(() => {
              navigate('/?error=auth_check_failed');
            }, 2000);
          }
        }
      }, 500);

      return () => clearInterval(checkAuth);
    };

    processCallback();
  }, [searchParams, navigate]);

  // If user is authenticated, go to dashboard
  useEffect(() => {
    if (!isPending && user) {
      navigate('/dashboard');
    }
  }, [user, isPending, navigate]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-emerald-50 to-blue-50">
      <div className="text-center">
        <div className="animate-spin inline-block mb-4">
          <Loader2 className="w-10 h-10 text-emerald-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-700 mb-2">{status}</h2>
        <p className="text-gray-500">Aguarde um momento...</p>
      </div>
    </div>
  );
}

