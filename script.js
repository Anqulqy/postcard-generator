async function generatePostcard() {
    const text = document.getElementById('text-input').value.trim();
    
    if (!text) {
        alert('请输入回忆文本！');
        return;
    }
    
    const memories = parseMemories(text);
    
    if (memories.length === 0) {
        alert('未能解析到有效的回忆条目，请检查格式！');
        return;
    }
    
    const photoInput = document.getElementById('photo-input');
    const photos = [];
    if (photoInput.files && photoInput.files.length > 0) {
        for (let file of photoInput.files) {
            const url = await readFileAsDataURL(file);
            photos.push(url);
        }
    }
    
    memories.forEach((memory, index) => {
        if (photos[index]) {
            memory.photoUrl = photos[index];
        }
    });
    
    renderPostcard(memories, text);
    document.getElementById('postcard-section').classList.remove('hidden');
    document.getElementById('postcard-section').scrollIntoView({ behavior: 'smooth' });
}

function parseMemories(text) {
    const memories = [];
    // 先按日文中点分割，如果没有则按换行分割
    let lines = text.includes('・') ? text.split('・') : text.split(/\\n|\n/);
    
    for (let line of lines) {
        line = line.trim();
        // 支持多种点号：· ・ •
        if (!line || line.length < 5) continue;
        
        // 匹配格式：3月20日 在【绿苑食堂】吃到了超好吃的红烧肉（那天你特别开心）
        let match = line.match(/(\d+\s*月\s*\d+\s*日)\s+在\s*【([^】]+)】\s*([^（(]+)(?:[（(]([^）)]+)[）)])?/);
        
        if (!match) {
            // 尝试匹配没有【】的格式
            match = line.match(/(\d+\s*月\s*\d+\s*日)\s+在\s*([^\s，,]+)\s*([^（(]+)(?:[（(]([^）)]+)[）)])?/);
        }
        
        if (!match) {
            // 尝试匹配没有"在"字的格式
            match = line.match(/(\d+\s*月\s*\d+\s*日)\s+([^（(]+?)(?:[（(]([^）)]+)[）)])?$/);
            if (match) {
                memories.push({
                    date: match[1].replace(/\s+/g, ''),
                    location: '',
                    description: match[2].trim(),
                    mood: match[3] || ''
                });
                continue;
            }
        }
        
        if (match) {
            memories.push({
                date: match[1].replace(/\s+/g, ''),
                location: match[2] || '',
                description: match[3].trim(),
                mood: match[4] || ''
            });
        }
    }
    
    return memories;
}

function readFileAsDataURL(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
    });
}

function renderPostcard(memories, originalText) {
    const grid = document.getElementById('memories-grid');
    grid.innerHTML = '';
    
    const lines = originalText.split(/\\n|\n/);
    const headerLine = lines[0] || '';
    const footerLine = lines[lines.length - 1] || '';
    
    if (headerLine && !headerLine.includes('·')) {
        document.querySelector('.postcard-title').textContent = headerLine.trim();
    }
    
    if (footerLine && !footerLine.includes('·') && footerLine !== headerLine) {
        document.querySelector('.postcard-footer p').textContent = footerLine.trim();
    }
    
    memories.forEach(memory => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        
        const textDiv = document.createElement('div');
        textDiv.className = 'memory-text';
        textDiv.innerHTML = `
            <div class="memory-date">${memory.date}</div>
            ${memory.location ? `<div class="memory-location">在 <strong>【${memory.location}】</strong></div>` : ''}
            <div class="memory-description">${memory.description}</div>
            ${memory.mood ? `<div class="memory-mood">${memory.mood}</div>` : ''}
        `;
        
        card.appendChild(textDiv);
        
        if (memory.photoUrl) {
            const img = document.createElement('img');
            img.src = memory.photoUrl;
            img.className = 'memory-photo';
            img.alt = memory.location;
            card.appendChild(img);
        }
        
        grid.appendChild(card);
    });
}

async function downloadPostcard() {
    const postcardContent = document.getElementById('postcard-content');
    const downloadBtn = document.querySelector('#postcard-section button');
    
    downloadBtn.textContent = '生成中...';
    downloadBtn.disabled = true;
    
    try {
        const canvas = await html2canvas(postcardContent, {
            backgroundColor: '#fff9e6',
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false
        });
        
        const link = document.createElement('a');
        link.download = `回忆明信片_${new Date().getTime()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        downloadBtn.textContent = '下载明信片';
        downloadBtn.disabled = false;
    } catch (error) {
        alert('下载失败，请重试！');
        downloadBtn.textContent = '下载明信片';
        downloadBtn.disabled = false;
    }
}
