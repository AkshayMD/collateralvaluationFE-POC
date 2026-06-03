/**
 * Configuration Page
 * Main configuration management page with tabs for different configuration sections
 */
import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import AssetTypeConfigTab from '../components/admin/AssetTypeConfigTab';
import GoldConfigTab from '../components/admin/GoldConfigTab';
import EquityPricesTab from '../components/admin/EquityPricesTab';
import CurrencyConfigTab from '../components/admin/CurrencyConfigTab';
import EmailConfigTab from '../components/admin/EmailConfigTab';
import EmailTemplateTab from '../components/admin/EmailTemplateTab';
import RecipientManagementTab from '../components/admin/RecipientManagementTab';
import ApiConfigurationTab from '../components/admin/ApiConfigurationTab';
import { PageHeader } from '@/shared/components/PageHeader';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import './ConfigurationPage.css';

const CONFIG_CARDS = [
  {
    label: 'Asset Types',
    slug: 'asset-types',
    headingPrefix: 'Configure',
    headingStrong: 'Asset Types',
    description: 'Manage valuation categories, cadence, reminder, and threshold rules.',
    category: 'Master Data',
    tabIndex: 0,
  },
  {
    label: 'Gold Configuration',
    slug: 'gold-configuration',
    headingPrefix: 'Configure',
    headingStrong: 'Gold Rules',
    description: 'Manage gold purity rules, price source, and valuation settings.',
    category: 'Valuation',
    tabIndex: 1,
  },
  {
    label: 'Equity Prices',
    slug: 'equity-prices',
    headingPrefix: 'Configure',
    headingStrong: 'Equity Prices',
    description: 'Manage listed equity valuation feeds and fallback behavior.',
    category: 'Valuation',
    tabIndex: 2,
  },
  {
    label: 'API Configuration',
    slug: 'api-configuration',
    headingPrefix: 'Configure',
    headingStrong: 'API Integration',
    description: 'Configure API endpoints, timeouts, and retry settings.',
    category: 'Integration',
    tabIndex: 3,
  },
  {
    label: 'Currencies',
    slug: 'currencies',
    headingPrefix: 'Configure',
    headingStrong: 'Currencies',
    description: 'Manage supported currencies for valuation operations.',
    category: 'Valuation',
    tabIndex: 4,
  },
  {
    label: 'Email Config',
    slug: 'email-config',
    headingPrefix: 'Configure',
    headingStrong: 'Email Config',
    description: 'Set SMTP and sender settings for notifications.',
    category: 'Communication',
    tabIndex: 5,
  },
  {
    label: 'Email Templates',
    slug: 'email-templates',
    headingPrefix: 'Configure',
    headingStrong: 'Templates',
    description: 'Maintain email templates used across workflows.',
    category: 'Communication',
    tabIndex: 6,
  },
  {
    label: 'Recipients',
    slug: 'recipients',
    headingPrefix: 'Configure',
    headingStrong: 'Recipients',
    description: 'Manage recipient groups and notification targets.',
    category: 'Communication',
    tabIndex: 7,
  },
];

const ConfigurationPage = () => {
  const navigate = useNavigate();
  const { section } = useParams();
  const [tabValue, setTabValue] = useState(0);
  const [activeCategory, setActiveCategory] = useState('All');
  const categoryGroups = ['All', 'Master Data', 'Valuation', 'Integration', 'Communication'];
  const selectedCard = useMemo(
    () => CONFIG_CARDS.find((card) => card.slug === section) || null,
    [section],
  );
  const showDetails = !!selectedCard;
  const activeTabIndex = selectedCard ? selectedCard.tabIndex : tabValue;

  const handleOpenConfig = (newValue) => {
    setTabValue(newValue);
  };

  return (
    <div className="config-page">
      <PageHeader
        title="Masters & Base Configuration"
        items={
          selectedCard
            ? [
                { label: 'Masters & Base Configuration', to: '/admin/config' },
                { label: selectedCard.label },
              ]
            : [{ label: 'Masters & Base Configuration' }]
        }
      />

      {!showDetails && (
        <Tabs value={activeCategory} onValueChange={setActiveCategory} className="gap-0">
          <TabsList
            aria-label="Filter by category"
            className="mb-5 h-auto min-h-9 w-fit max-w-full flex-wrap justify-start gap-0.5 rounded-[14px] !border !border-[#e2e5eb] !bg-[#e8eaef] text-[#4b5563]"
          >
            {categoryGroups.map((category) => (
              <TabsTrigger
                key={category}
                compact
                value={category}
                className="rounded-[10px] px-2.5 py-1 text-sm font-semibold !text-[#4b5563] data-[state=active]:!text-[#111827]"
              >
                {category}
              </TabsTrigger>
            ))}
          </TabsList>

          {categoryGroups.map((category) => (
            <TabsContent key={category} value={category} className="mt-0 outline-none">
              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {CONFIG_CARDS.filter(
                  (card) => category === 'All' || card.category === category,
                ).map((card) => (
                  <Card key={card.label} className="flex h-full min-h-[176px] flex-col">
                    <CardHeader className="flex flex-1 flex-col">
                      <div className="mb-1 text-slate-900" aria-hidden="true">
                        <ShieldOutlinedIcon sx={{ fontSize: 18 }} />
                      </div>
                      <p className="mb-0 text-[0.8rem] font-bold leading-5 text-slate-500">{card.headingPrefix}</p>
                      <CardTitle className="mt-1 text-base font-bold leading-tight text-slate-900">
                        {card.headingStrong}
                      </CardTitle>
                      <CardDescription className="mt-2 text-sm leading-snug">{card.description}</CardDescription>
                    </CardHeader>
                    <CardFooter className="mt-auto flex border-t-0 p-6 pt-0">
                      <Button
                        type="button"
                        onClick={() => {
                          handleOpenConfig(card.tabIndex);
                          navigate(`/admin/config/${card.slug}`);
                        }}
                      >
                        Manage →
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </section>
            </TabsContent>
          ))}
        </Tabs>
      )}

      {showDetails && (
        <section key={selectedCard.slug} className="config-details-card config-details-slide-in">
          <div className="config-details-header">
            <h3>{selectedCard.label}</h3>
            <Button type="button" variant="secondary" onClick={() => navigate('/admin/config')}>
              Close
            </Button>
          </div>
          <div className="config-details-body">
            {activeTabIndex === 0 && <AssetTypeConfigTab />}
            {activeTabIndex === 1 && <GoldConfigTab />}
            {activeTabIndex === 2 && <EquityPricesTab />}
            {activeTabIndex === 3 && <ApiConfigurationTab />}
            {activeTabIndex === 4 && <CurrencyConfigTab />}
            {activeTabIndex === 5 && <EmailConfigTab />}
            {activeTabIndex === 6 && <EmailTemplateTab />}
            {activeTabIndex === 7 && <RecipientManagementTab />}
          </div>
        </section>
      )}
    </div>
  );
};

export default ConfigurationPage;

