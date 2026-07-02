import { useState, useEffect } from 'react';
import { useGetSiteSettings, useUpdateSiteSettings, getGetSiteSettingsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { HexColorPicker } from 'react-colorful';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Paintbrush, LayoutTemplate, Settings2, Save, Undo } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';

export default function AdminCustomize() {
  const { data: settings, isLoading } = useGetSiteSettings();
  const updateSettings = useUpdateSiteSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formData, setFormData] = useState<any>({});
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        siteName: settings.siteName,
        siteDescription: settings.siteDescription || '',
        primaryColor: settings.primaryColor || '#8B5CF6',
        accentColor: settings.accentColor || '#EC4899',
        backgroundColor: settings.backgroundColor || '#0A0A0F',
        textColor: settings.textColor || '#FAFAFA',
        fontFamily: settings.fontFamily || 'Plus Jakarta Sans',
        logoUrl: settings.logoUrl || '',
        bannerUrl: settings.bannerUrl || '',
        allowRegistration: settings.allowRegistration ?? true,
      });
      setHasChanges(false);
    }
  }, [settings]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({ data: formData });
      queryClient.invalidateQueries({ queryKey: getGetSiteSettingsQueryKey() });
      toast({ title: 'Settings saved', description: 'Changes have been applied successfully.' });
      setHasChanges(false);
      
      // Need to force a reload to apply new CSS variables globally easily
      setTimeout(() => window.location.reload(), 1000);
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    }
  };

  if (isLoading) return <div className="p-8 animate-pulse text-center">Loading settings...</div>;

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 lg:p-8 pb-32">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-2 tracking-tight">Site Customization</h1>
          <p className="text-muted-foreground">Shape the look and feel of your community.</p>
        </div>
        <div className="flex gap-2">
          {hasChanges && (
            <Button variant="ghost" onClick={() => window.location.reload()}>
              <Undo className="w-4 h-4 mr-2" /> Discard
            </Button>
          )}
          <Button onClick={handleSave} disabled={!hasChanges || updateSettings.isPending} className="glow-effect">
            <Save className="w-4 h-4 mr-2" /> 
            {updateSettings.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="identity" className="w-full space-y-6">
        <TabsList className="bg-card/50 border border-border/50">
          <TabsTrigger value="identity"><LayoutTemplate className="w-4 h-4 mr-2"/> Identity & Branding</TabsTrigger>
          <TabsTrigger value="theme"><Paintbrush className="w-4 h-4 mr-2"/> Theme Colors</TabsTrigger>
          <TabsTrigger value="system"><Settings2 className="w-4 h-4 mr-2"/> System</TabsTrigger>
        </TabsList>

        <TabsContent value="identity" className="space-y-6">
          <Card className="bg-card/40 border-border/40">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label>Site Name</Label>
                <Input value={formData.siteName} onChange={e => handleChange('siteName', e.target.value)} className="bg-background/50" />
              </div>
              <div className="grid gap-2">
                <Label>Description</Label>
                <Input value={formData.siteDescription} onChange={e => handleChange('siteDescription', e.target.value)} className="bg-background/50" />
              </div>
              <div className="grid gap-2">
                <Label>Logo URL</Label>
                <Input value={formData.logoUrl} onChange={e => handleChange('logoUrl', e.target.value)} placeholder="https://..." className="bg-background/50" />
              </div>
              <div className="grid gap-2">
                <Label>Banner Image URL</Label>
                <Input value={formData.bannerUrl} onChange={e => handleChange('bannerUrl', e.target.value)} placeholder="https://..." className="bg-background/50" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="theme" className="space-y-6">
          <Card className="bg-card/40 border-border/40">
            <CardHeader>
              <CardTitle>Color Palette</CardTitle>
              <CardDescription>Select the core colors for your interface. These will be converted to CSS variables.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <ColorPickerField label="Primary Color (Accents, Buttons)" value={formData.primaryColor} onChange={(v) => handleChange('primaryColor', v)} />
              <ColorPickerField label="Secondary Accent Color" value={formData.accentColor} onChange={(v) => handleChange('accentColor', v)} />
              
              <div className="col-span-1 md:col-span-2 mt-4 p-6 rounded-xl border border-border/50 bg-background/50 relative overflow-hidden">
                {/* Live Preview Card */}
                <h3 className="text-sm font-medium mb-4 text-muted-foreground">Live Preview (Approximation)</h3>
                
                <div 
                  className="p-6 rounded-lg border shadow-xl flex flex-col gap-4 relative z-10"
                  style={{ backgroundColor: formData.backgroundColor || '#0A0A0F', borderColor: 'rgba(255,255,255,0.1)' }}
                >
                  <div className="flex gap-4 items-center">
                    <div className="w-10 h-10 rounded-full" style={{ backgroundColor: formData.primaryColor }}></div>
                    <div className="flex-1 h-4 rounded" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}></div>
                  </div>
                  <div className="h-20 rounded border" style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderColor: 'rgba(255,255,255,0.05)' }}></div>
                  <div className="flex justify-end gap-2">
                    <div className="px-4 py-2 text-sm rounded font-medium cursor-default opacity-80" style={{ backgroundColor: 'transparent', color: formData.textColor || '#fff' }}>Cancel</div>
                    <div className="px-4 py-2 text-sm rounded font-medium cursor-default shadow-[0_0_15px_rgba(0,0,0,0.5)]" style={{ backgroundColor: formData.primaryColor, color: '#fff' }}>Publish</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <Card className="bg-card/40 border-border/40">
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-background/30">
                <div>
                  <h4 className="font-medium text-white">Allow Public Registration</h4>
                  <p className="text-sm text-muted-foreground">When disabled, new members must be invited by an admin.</p>
                </div>
                <Switch 
                  checked={formData.allowRegistration} 
                  onCheckedChange={(checked) => handleChange('allowRegistration', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ColorPickerField({ label, value, onChange }: { label: string, value: string, onChange: (val: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-3 items-center">
        <Popover>
          <PopoverTrigger asChild>
            <button 
              className="w-10 h-10 rounded-md border border-border/50 shadow-sm cursor-pointer hover:scale-105 transition-transform"
              style={{ backgroundColor: value }}
            />
          </PopoverTrigger>
          <PopoverContent className="w-auto p-3 bg-card border-border/50" align="start">
            <HexColorPicker color={value} onChange={onChange} />
          </PopoverContent>
        </Popover>
        <Input 
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-sm w-32 bg-background/50 uppercase"
        />
      </div>
    </div>
  );
}