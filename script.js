
// 좋아하는 음식 관리
function getFavorites() {
    const favorites = localStorage.getItem('favoriteFoods');
    return favorites ? JSON.parse(favorites) : [];
}

function toggleFavorite(foodName) {
    let favorites = getFavorites();
    const index = favorites.indexOf(foodName);
    
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push(foodName);
    }
    
    localStorage.setItem('favoriteFoods', JSON.stringify(favorites));
    return favorites.includes(foodName);
}

function isFavorite(foodName) {
    return getFavorites().includes(foodName);
}

// 영양소 데이터베이스 (100g 당)
const nutritionDB = {
    '밥': { calories: 130, carbs: 28, protein: 2.7, fat: 0.3 },
    '현미밥': { calories: 111, carbs: 23, protein: 2.6, fat: 0.9 },
    '김치찌개': { calories: 19, carbs: 2.8, protein: 1.5, fat: 0.5 },
    '된장찌개': { calories: 31, carbs: 3.4, protein: 2.1, fat: 1.3 },
    '미역국': { calories: 13, carbs: 1.3, protein: 1.1, fat: 0.3 },
    '콩나물국': { calories: 13, carbs: 1.7, protein: 1.3, fat: 0.1 },
    '닭고기': { calories: 200, carbs: 0, protein: 31, fat: 7.4 },
    '돼지고기': { calories: 242, carbs: 0, protein: 27, fat: 14 },
    '소고기': { calories: 250, carbs: 0, protein: 26, fat: 15 },
    '생선': { calories: 206, carbs: 0, protein: 22, fat: 12 },
    '계란': { calories: 155, carbs: 1.1, protein: 13, fat: 11 },
    '두부': { calories: 76, carbs: 1.9, protein: 8.1, fat: 4.8 },
    '김치': { calories: 18, carbs: 2.4, protein: 2, fat: 0.6 },
    '나물': { calories: 20, carbs: 3, protein: 2, fat: 0.5 },
    '샐러드': { calories: 15, carbs: 3, protein: 1, fat: 0.1 },
    '우유': { calories: 61, carbs: 4.8, protein: 3.2, fat: 3.3 },
    '빵': { calories: 265, carbs: 49, protein: 9, fat: 4.2 },
    '국수': { calories: 131, carbs: 25, protein: 4.3, fat: 1.1 },
    '라면': { calories: 458, carbs: 60, protein: 10, fat: 20 },
    '떡': { calories: 235, carbs: 51, protein: 4.1, fat: 1.4 }
};

// 페이지 로드 시 오늘 날짜로 초기화
document.addEventListener('DOMContentLoaded', function() {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    document.getElementById('mealDate').value = formattedDate;
    
    // 조회 버튼 클릭 이벤트
    document.getElementById('searchBtn').addEventListener('click', getMealInfo);
    
    // 엔터키로도 조회 가능
    document.getElementById('mealDate').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            getMealInfo();
        }
    });
    
    // 기간 선택 변경 이벤트
    document.querySelectorAll('input[name="period"]').forEach(radio => {
        radio.addEventListener('change', function() {
            updateDateLabel();
            clearAllMealInfo();
        });
    });
    
    // 페이지 로드 시 오늘 급식 정보 자동 조회
    getMealInfo();
});

function updateDateLabel() {
    const selectedPeriod = document.querySelector('input[name="period"]:checked').value;
    const dateLabel = document.querySelector('label[for="mealDate"]');
    
    switch(selectedPeriod) {
        case 'daily':
            dateLabel.textContent = '날짜 선택:';
            break;
        case 'weekly':
            dateLabel.textContent = '주간 기준일:';
            break;
        case 'monthly':
            dateLabel.textContent = '월 선택:';
            break;
    }
}

async function getMealInfo() {
    const dateInput = document.getElementById('mealDate').value;
    const selectedPeriod = document.querySelector('input[name="period"]:checked').value;
    
    if (!dateInput) {
        alert('날짜를 선택해주세요.');
        return;
    }
    
    // 로딩 상태 표시
    showLoading(true);
    hideError();
    clearAllMealInfo();
    
    try {
        if (selectedPeriod === 'daily') {
            await getDailyMealInfo(dateInput);
        } else if (selectedPeriod === 'weekly') {
            await getWeeklyMealInfo(dateInput);
        } else if (selectedPeriod === 'monthly') {
            await getMonthlyMealInfo(dateInput);
        }
    } catch (error) {
        console.error('급식 정보 조회 오류:', error);
        showError(error.message);
    } finally {
        showLoading(false);
    }
}

async function getDailyMealInfo(dateInput) {
    const formattedDate = dateInput.replace(/-/g, '');
    
    try {
        const mealItems = await fetchMealDataWithRetry(formattedDate, 3);
        
        if (mealItems.length === 0) {
            showNoMealInfo();
        } else {
            const mealData = { lunch: mealItems };
            displayMealInfo(null, mealData);
            document.getElementById('mealTitle').textContent = '오늘의 급식';
        }
    } catch (error) {
        console.error('일일 급식 정보 조회 오류:', error);
        throw error;
    }
}

async function getWeeklyMealInfo(dateInput) {
    const baseDate = new Date(dateInput);
    const dayOfWeek = baseDate.getDay();
    const monday = new Date(baseDate);
    monday.setDate(baseDate.getDate() - dayOfWeek + 1);
    
    const weekDates = [];
    for (let i = 0; i < 5; i++) { // 월~금
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);
        weekDates.push(date);
    }
    
    const weekMealData = [];
    
    for (let i = 0; i < weekDates.length; i++) {
        const date = weekDates[i];
        const formattedDate = date.toISOString().split('T')[0].replace(/-/g, '');
        const dayName = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
        const dateStr = `${date.getMonth() + 1}/${date.getDate()}(${dayName})`;
        
        // API 요청 간격을 두기 위해 딜레이 추가
        if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        const mealItems = await fetchMealDataWithRetry(formattedDate, 2);
        
        weekMealData.push({
            date: dateStr,
            meals: mealItems
        });
    }
    
    displayPeriodMealInfo(weekMealData, `주간 급식 정보 (${new Date(dateInput).getMonth() + 1}월 ${Math.ceil(new Date(dateInput).getDate() / 7)}주차)`);
}

async function getMonthlyMealInfo(dateInput) {
    const baseDate = new Date(dateInput);
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const monthMealData = [];
    let requestCount = 0;
    
    for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(year, month, day);
        const dayOfWeek = date.getDay();
        
        // 주말 제외
        if (dayOfWeek === 0 || dayOfWeek === 6) continue;
        
        const formattedDate = date.toISOString().split('T')[0].replace(/-/g, '');
        const dayName = ['일', '월', '화', '수', '목', '금', '토'][dayOfWeek];
        const dateStr = `${month + 1}/${day}(${dayName})`;
        
        // API 요청 간격을 두기 위해 딜레이 추가
        if (requestCount > 0) {
            await new Promise(resolve => setTimeout(resolve, 1200));
        }
        requestCount++;
        
        const mealItems = await fetchMealDataWithRetry(formattedDate, 2);
        
        monthMealData.push({
            date: dateStr,
            meals: mealItems
        });
    }
    
    displayPeriodMealInfo(monthMealData, `${year}년 ${month + 1}월 급식 정보`);
}

function displayMealInfo(mealRows, mealData = null) {
    if (mealData) {
        // 이미 처리된 데이터가 전달된 경우
        updateMealDisplay('lunch', mealData.lunch);
        calculateAndDisplayTotalNutrition(mealData);
        return;
    }
    
    // 기존 로직 (XML 파싱)
    const processedMealData = {
        lunch: []
    };
    
    // 각 급식 정보 파싱 (중식만)
    for (let i = 0; i < mealRows.length; i++) {
        const row = mealRows[i];
        const mealCode = getTextContent(row, 'MMEAL_SC_CODE');
        const dishName = getTextContent(row, 'DDISH_NM');
        
        if (dishName && mealCode === '2') { // 중식만 처리
            // 급식 메뉴에서 알레르기 정보 제거 및 정리
            const cleanDishName = cleanMealText(dishName);
            processedMealData.lunch.push(cleanDishName);
        }
    }
    
    // 중식 UI 업데이트
    updateMealDisplay('lunch', processedMealData.lunch);
    
    // 총 영양정보 계산 및 표시
    calculateAndDisplayTotalNutrition(processedMealData);
}

function getTextContent(element, tagName) {
    const tag = element.getElementsByTagName(tagName)[0];
    return tag ? tag.textContent : '';
}

function cleanMealText(text) {
    // 알레르기 정보 제거 (괄호 안의 숫자들)
    return text
        .replace(/\([0-9.,\s]+\)/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .split('<br/>')
        .filter(item => item.trim() !== '')
        .join('\n');
}

function updateMealDisplay(mealType, menuItems) {
    const contentElement = document.getElementById(`${mealType}Content`);
    
    if (menuItems.length === 0) {
        contentElement.innerHTML = '급식 정보가 없습니다.';
        contentElement.classList.remove('has-menu');
    } else {
        const menuText = menuItems.join('\n');
        const menuHtml = menuText
            .split('\n')
            .filter(item => item.trim() !== '')
            .map(item => {
                const cleanDish = item.trim();
                const nutrition = calculateNutritionForDish(cleanDish);
                
                const heartClass = isFavorite(cleanDish) ? 'favorite' : '';
                
                if (nutrition.calories > 0) {
                    return `
                        <div class="menu-item-with-nutrition">
                            <div class="menu-item-header">
                                <span class="menu-item-name">${cleanDish}</span>
                                <button class="heart-btn ${heartClass}" onclick="handleHeartClick('${cleanDish.replace(/'/g, "\\'")}', this)">
                                    ${isFavorite(cleanDish) ? '❤️' : '🤍'}
                                </button>
                            </div>
                            <div class="nutrition-info">
                                <span class="nutrition-tag calories">${Math.round(nutrition.calories)}kcal</span>
                                <span class="nutrition-tag carbs">탄${Math.round(nutrition.carbs)}g</span>
                                <span class="nutrition-tag protein">단${Math.round(nutrition.protein)}g</span>
                                <span class="nutrition-tag fat">지${Math.round(nutrition.fat)}g</span>
                            </div>
                        </div>
                    `;
                } else {
                    return `
                        <div class="menu-item-with-nutrition">
                            <div class="menu-item-header">
                                <span class="menu-item-name">${cleanDish}</span>
                                <button class="heart-btn ${heartClass}" onclick="handleHeartClick('${cleanDish.replace(/'/g, "\\'")}', this)">
                                    ${isFavorite(cleanDish) ? '❤️' : '🤍'}
                                </button>
                            </div>
                        </div>
                    `;
                }
            })
            .join('');
        
        contentElement.innerHTML = menuHtml;
        contentElement.classList.add('has-menu');
    }
}

function showLoading(show) {
    const loadingElement = document.getElementById('loading');
    loadingElement.style.display = show ? 'block' : 'none';
}

function showError(errorMessage) {
    const errorElement = document.getElementById('errorMessage');
    if (errorMessage) {
        errorElement.innerHTML = `<p>급식 정보를 불러오는 중 오류가 발생했습니다: ${errorMessage}</p>`;
    } else {
        errorElement.innerHTML = '<p>급식 정보를 불러오는 중 오류가 발생했습니다.</p>';
    }
    errorElement.style.display = 'block';
}

function hideError() {
    const errorElement = document.getElementById('errorMessage');
    errorElement.style.display = 'none';
}

function clearMealInfo() {
    const contentElement = document.getElementById('lunchContent');
    contentElement.innerHTML = '급식 정보를 불러오는 중...';
    contentElement.classList.remove('has-menu');
}

function clearAllMealInfo() {
    clearMealInfo();
    document.getElementById('mealInfo').style.display = 'flex';
    document.getElementById('periodMealInfo').style.display = 'none';
    
    const nutritionElement = document.getElementById('totalNutrition');
    if (nutritionElement) {
        nutritionElement.style.display = 'none';
    }
}

function displayPeriodMealInfo(periodMealData, title) {
    document.getElementById('mealInfo').style.display = 'none';
    document.getElementById('periodMealInfo').style.display = 'block';
    
    const nutritionElement = document.getElementById('totalNutrition');
    if (nutritionElement) {
        nutritionElement.style.display = 'none';
    }
    
    const periodMealGrid = document.getElementById('periodMealGrid');
    
    let gridHTML = `<h2 style="grid-column: 1 / -1; text-align: center; margin-bottom: 20px; color: #333;">${title}</h2>`;
    
    periodMealData.forEach(dayData => {
        const dayNutrition = calculateNutritionForMenu([dayData.meals.join('\n')]);
        
        gridHTML += `
            <div class="day-meal-card">
                <h4>${dayData.date}</h4>
                <div class="meal-content">
                    ${dayData.meals.length > 0 ? 
                        dayData.meals.map(meal => {
                            const dishes = meal.split('\n').filter(dish => dish.trim() !== '');
                            return dishes.map(dish => {
                                const cleanDish = dish.trim();
                                const nutrition = calculateNutritionForDish(cleanDish);
                                const heartClass = isFavorite(cleanDish) ? 'favorite' : '';
                                
                                return `
                                    <div class="menu-item-with-nutrition">
                                        <div class="menu-item-header">
                                            <span class="menu-item-name">${cleanDish}</span>
                                            <button class="heart-btn ${heartClass}" onclick="handleHeartClick('${cleanDish.replace(/'/g, "\\'")}', this)">
                                                ${isFavorite(cleanDish) ? '❤️' : '🤍'}
                                            </button>
                                        </div>
                                        ${nutrition.calories > 0 ? `
                                            <div class="nutrition-info">
                                                <span class="nutrition-tag calories">${Math.round(nutrition.calories)}kcal</span>
                                                <span class="nutrition-tag carbs">탄${Math.round(nutrition.carbs)}g</span>
                                                <span class="nutrition-tag protein">단${Math.round(nutrition.protein)}g</span>
                                                <span class="nutrition-tag fat">지${Math.round(nutrition.fat)}g</span>
                                            </div>
                                        ` : ''}
                                    </div>
                                `;
                            }).join('');
                        }).join('') : 
                        '<p style="color: #6c757d; text-align: center;">급식 정보 없음</p>'
                    }
                </div>
                ${dayData.meals.length > 0 && dayNutrition.calories > 0 ? `
                    <div class="day-nutrition-summary">
                        <h5>영양정보</h5>
                        <div class="day-nutrition-grid">
                            <div class="day-nutrition-item">
                                <span class="day-nutrition-label">칼로리</span>
                                <span class="day-nutrition-value">${Math.round(dayNutrition.calories)}kcal</span>
                            </div>
                            <div class="day-nutrition-item">
                                <span class="day-nutrition-label">탄수화물</span>
                                <span class="day-nutrition-value">${Math.round(dayNutrition.carbs)}g</span>
                            </div>
                            <div class="day-nutrition-item">
                                <span class="day-nutrition-label">단백질</span>
                                <span class="day-nutrition-value">${Math.round(dayNutrition.protein)}g</span>
                            </div>
                            <div class="day-nutrition-item">
                                <span class="day-nutrition-label">지방</span>
                                <span class="day-nutrition-value">${Math.round(dayNutrition.fat)}g</span>
                            </div>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    });
    
    periodMealGrid.innerHTML = gridHTML;
}

function showNoMealInfo() {
    const contentElement = document.getElementById('lunchContent');
    contentElement.innerHTML = '해당 날짜에 급식 정보가 없습니다.';
    contentElement.classList.remove('has-menu');
    
    // 영양정보도 숨기기
    const nutritionElement = document.getElementById('totalNutrition');
    if (nutritionElement) {
        nutritionElement.style.display = 'none';
    }
}

function calculateNutritionForDish(dishName) {
    const cleanDish = dishName.trim();
    
    // 영양소 데이터베이스에서 매칭되는 음식 찾기
    let matchedNutrition = null;
    for (const [foodName, nutrition] of Object.entries(nutritionDB)) {
        if (cleanDish.includes(foodName)) {
            matchedNutrition = nutrition;
            break;
        }
    }
    
    // 매칭되는 음식이 있으면 영양소 계산 (일반적인 1인분 기준으로 계산)
    if (matchedNutrition) {
        const portionMultiplier = getPortionMultiplier(cleanDish);
        return {
            calories: matchedNutrition.calories * portionMultiplier,
            carbs: matchedNutrition.carbs * portionMultiplier,
            protein: matchedNutrition.protein * portionMultiplier,
            fat: matchedNutrition.fat * portionMultiplier
        };
    }
    
    return { calories: 0, carbs: 0, protein: 0, fat: 0 };
}

function calculateNutritionForMenu(menuItems) {
    let totalNutrition = {
        calories: 0,
        carbs: 0,
        protein: 0,
        fat: 0
    };
    
    menuItems.forEach(menuText => {
        const dishes = menuText.split('\n').filter(dish => dish.trim() !== '');
        dishes.forEach(dish => {
            const cleanDish = dish.trim();
            
            // 영양소 데이터베이스에서 매칭되는 음식 찾기
            let matchedNutrition = null;
            for (const [foodName, nutrition] of Object.entries(nutritionDB)) {
                if (cleanDish.includes(foodName)) {
                    matchedNutrition = nutrition;
                    break;
                }
            }
            
            // 매칭되는 음식이 있으면 영양소 추가 (일반적인 1인분 기준으로 계산)
            if (matchedNutrition) {
                const portionMultiplier = getPortionMultiplier(cleanDish);
                totalNutrition.calories += matchedNutrition.calories * portionMultiplier;
                totalNutrition.carbs += matchedNutrition.carbs * portionMultiplier;
                totalNutrition.protein += matchedNutrition.protein * portionMultiplier;
                totalNutrition.fat += matchedNutrition.fat * portionMultiplier;
            }
        });
    });
    
    return totalNutrition;
}

function getPortionMultiplier(dishName) {
    // 음식 이름에 따라 일반적인 1인분 비율 추정
    if (dishName.includes('밥')) return 1.5; // 밥 1공기 약 150g
    if (dishName.includes('국') || dishName.includes('찌개')) return 2.0; // 국물류 약 200ml
    if (dishName.includes('김치')) return 0.5; // 김치 약 50g
    if (dishName.includes('나물')) return 0.8; // 나물류 약 80g
    return 1.0; // 기본 100g
}

function calculateAndDisplayTotalNutrition(mealData) {
    // 중식 영양소 계산
    const lunchNutrition = calculateNutritionForMenu(mealData.lunch);
    
    // UI에 표시
    displayTotalNutrition(lunchNutrition);
}

function displayTotalNutrition(nutrition) {
    let nutritionElement = document.getElementById('totalNutrition');
    
    if (!nutritionElement) {
        // 영양정보 컨테이너가 없으면 생성
        const mealInfoContainer = document.getElementById('mealInfo');
        nutritionElement = document.createElement('div');
        nutritionElement.id = 'totalNutrition';
        nutritionElement.className = 'nutrition-summary';
        mealInfoContainer.parentNode.insertBefore(nutritionElement, mealInfoContainer.nextSibling);
    }
    
    nutritionElement.innerHTML = `
        <h2>오늘 급식의 영양정보</h2>
        <div class="nutrition-grid">
            <div class="nutrition-item">
                <span class="nutrition-label">총 칼로리</span>
                <span class="nutrition-value">${Math.round(nutrition.calories)} kcal</span>
            </div>
            <div class="nutrition-item">
                <span class="nutrition-label">탄수화물</span>
                <span class="nutrition-value">${Math.round(nutrition.carbs)} g</span>
            </div>
            <div class="nutrition-item">
                <span class="nutrition-label">단백질</span>
                <span class="nutrition-value">${Math.round(nutrition.protein)} g</span>
            </div>
            <div class="nutrition-item">
                <span class="nutrition-label">지방</span>
                <span class="nutrition-value">${Math.round(nutrition.fat)} g</span>
            </div>
        </div>
        <p class="nutrition-note">* 영양정보는 일반적인 식품 데이터를 기준으로 한 추정치입니다.</p>
    `;
    
    nutritionElement.style.display = 'block';
}

// 백업 급식 데이터
const backupMealData = {
    // 기본 급식 메뉴 (샘플)
    default: [
        '쌀밥',
        '김치찌개',
        '돼지고기불고기',
        '배추김치',
        '미역국',
        '우유'
    ]
};

// 재시도 기능이 있는 API 요청 함수
async function fetchMealDataWithRetry(formattedDate, maxRetries = 2) {
    const apiUrl = `https://open.neis.go.kr/hub/mealServiceDietInfo?ATPT_OFCDC_SC_CODE=J10&SD_SCHUL_CODE=7530475&MLSV_YMD=${formattedDate}&Type=xml`;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            // 더 안정적인 CORS 프록시들 사용
            const proxies = [
                `https://api.allorigins.win/raw?url=${encodeURIComponent(apiUrl)}`,
                `https://thingproxy.freeboard.io/fetch/${encodeURIComponent(apiUrl)}`,
                `https://cors-anywhere.herokuapp.com/${apiUrl}`,
                `https://proxy.cors.sh/${apiUrl}`
            ];
            
            const proxyUrl = proxies[attempt % proxies.length];
            
            const response = await fetch(proxyUrl, {
                method: 'GET',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'text/xml, application/xml',
                },
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const xmlText = await response.text();
            let mealItems = [];
            
            if (xmlText && xmlText.trim() !== '') {
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
                
                // 에러 체크
                const errorElement = xmlDoc.querySelector('RESULT CODE');
                if (errorElement && errorElement.textContent !== 'INFO-000') {
                    console.log('API에서 해당 날짜의 급식 정보가 없다고 응답');
                    return [];
                }
                
                const mealRows = xmlDoc.getElementsByTagName('row');
                
                for (let i = 0; i < mealRows.length; i++) {
                    const row = mealRows[i];
                    const mealCode = getTextContent(row, 'MMEAL_SC_CODE');
                    const dishName = getTextContent(row, 'DDISH_NM');
                    
                    if (dishName && mealCode === '2') {
                        const cleanDishName = cleanMealText(dishName);
                        mealItems.push(cleanDishName);
                    }
                }
            }
            
            return mealItems;
            
        } catch (error) {
            console.warn(`API 요청 시도 ${attempt + 1}/${maxRetries} 실패:`, error.message);
            
            if (attempt === maxRetries - 1) {
                // 모든 시도가 실패했을 때 빈 배열 반환 (에러를 던지지 않음)
                console.log('API 요청 실패, 빈 급식 정보 반환');
                return [];
            }
            
            // 재시도 전 대기
            await new Promise(resolve => setTimeout(resolve, 2000 * (attempt + 1)));
        }
    }
    
    return [];
}

// 하트 클릭 핸들러
function handleHeartClick(foodName, buttonElement) {
    const isFav = toggleFavorite(foodName);
    
    // 버튼 상태 업데이트
    buttonElement.textContent = isFav ? '❤️' : '🤍';
    buttonElement.classList.toggle('favorite', isFav);
    
    // 애니메이션 효과
    buttonElement.classList.add('heart-animation');
    setTimeout(() => {
        buttonElement.classList.remove('heart-animation');
    }, 300);
}
