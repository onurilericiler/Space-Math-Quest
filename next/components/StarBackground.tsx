import React from 'react';

const StarBackground: React.FC = () => {
    return (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" style={{ opacity: 0.8 }}>
            <style>
                {`
                    @keyframes starScroll {
                        from { background-position-y: 0; }
                        to { background-position-y: 200px; }
                    }
                `}
            </style>
            <div
                className="absolute inset-0 w-full h-full"
                style={{
                    backgroundImage: 'url(/assets/star_pattern.svg)',
                    backgroundRepeat: 'repeat',
                    animation: 'starScroll 10s linear infinite',
                }}
            />
        </div>
    );
};

export default StarBackground;
