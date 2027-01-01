/** 설정에 보이는 지금 버전. 단계를 마칠 때 README와 함께 고친다. 검사가 둘이 같은지 본다. */
export const appVersion = { stage: 139, date: '2027-01-02' } as const;
export const versionText = () => { const [year, month, day] = appVersion.date.split('-').map(Number); return `${appVersion.stage} (${year}년 ${month}월 ${day}일)`; };
