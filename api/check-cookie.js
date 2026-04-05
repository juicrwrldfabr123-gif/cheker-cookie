// api/check-cookie.js
export default async function handler(req, res) {
    // Configurar CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    
    const { cookie } = req.body;
    
    if (!cookie) {
        return res.status(400).json({ error: 'Cookie is required' });
    }
    
    try {
        // Limpar o cookie
        let cleanCookie = cookie.trim();
        if (cleanCookie.includes('.ROBLOSECURITY=')) {
            cleanCookie = cleanCookie.split('.ROBLOSECURITY=')[1].split(';')[0];
        }
        
        console.log('Checking cookie...');
        
        // 1. Verificar autenticação
        const userResponse = await fetch('https://users.roblox.com/v1/users/authenticated', {
            method: 'GET',
            headers: {
                'Cookie': `.ROBLOSECURITY=${cleanCookie}`,
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        
        if (!userResponse.ok) {
            return res.status(200).json({ 
                isValid: false, 
                error: 'Invalid cookie' 
            });
        }
        
        const userData = await userResponse.json();
        
        // 2. Obter Robux
        let robux = 0;
        try {
            const robuxResponse = await fetch('https://economy.roblox.com/v1/users/authenticated/currency', {
                method: 'GET',
                headers: {
                    'Cookie': `.ROBLOSECURITY=${cleanCookie}`,
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });
            
            if (robuxResponse.ok) {
                const robuxData = await robuxResponse.json();
                robux = robuxData.robux || 0;
            }
        } catch (err) {
            console.error('Error fetching robux:', err);
        }
        
        // 3. Verificar Premium
        let hasPremium = false;
        try {
            const premiumResponse = await fetch('https://premiumfeatures.roblox.com/v1/users/authenticated/premium-features', {
                method: 'GET',
                headers: {
                    'Cookie': `.ROBLOSECURITY=${cleanCookie}`,
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });
            
            if (premiumResponse.ok) {
                const premiumData = await premiumResponse.json();
                hasPremium = premiumData.isPremium || false;
            }
        } catch (err) {
            console.error('Error fetching premium:', err);
        }
        
        // 4. Calcular idade da conta
        const createdAt = new Date(userData.created);
        const now = new Date();
        const accountAge = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));
        
        // 5. Verificar 2FA
        const has2FA = userData.twoFactorEnabled || false;
        
        return res.status(200).json({
            isValid: true,
            userData: {
                id: userData.id,
                name: userData.name,
                displayName: userData.displayName,
                robux: robux,
                hasPremium: hasPremium,
                has2FA: has2FA,
                accountAge: accountAge,
                created: userData.created,
                avatarUrl: `https://www.roblox.com/headshot-thumbnail/image?userId=${userData.id}&width=150&height=150&format=png`
            }
        });
        
    } catch (error) {
        console.error('Error:', error);
        return res.status(500).json({ 
            isValid: false, 
            error: 'Server error: ' + error.message 
        });
    }
}