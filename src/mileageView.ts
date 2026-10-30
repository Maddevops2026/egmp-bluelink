import { getTable, Div, P, Spacer, quickOptions, textInput, form } from 'lib/scriptable-utils'
import { getConfig, setConfig, getMileageConfig, MileageConfig } from 'config'
import { t, getLocale } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import { readTrips, getTripDistance, updateTrip, buildMileageCsv, MileageTrip } from 'lib/mileage'
import { getVehicleDistanceUnit } from 'lib/format'

const { present, connect, setState } = getTable<{ trips: MileageTrip[] }>({ name: 'Business Mileage' })

/**
 * Business mileage screen: totals of the year, trips (tap to edit), CSV export and settings.
 */
export async function loadMileageScreen() {
  return present({
    defaultState: { trips: readTrips() },
    render: () => [title(), totals(), tripRows(), Spacer({ rowHeight: 20 }), exportRows(), settingsRow()],
  })
}

const title = connect(() =>
  Div([P(t('mileage.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 28, align: 'left' })]),
)

const totals = connect(({ state: { trips } }) => {
  const config = getConfig()
  const year = new Date().getFullYear()
  const thisYear = trips.filter((x) => x.end !== undefined && new Date(x.start).getFullYear() === year)
  const sum = (category: string) =>
    Math.round(thisYear.filter((x) => x.category === category).reduce((total, x) => total + getTripDistance(x), 0))
  const business = sum('business')
  const personal = sum('personal')
  const share = business + personal > 0 ? Math.round((business / (business + personal)) * 100) : 0
  return Div(
    [
      P(
        t('mileage.totals', {
          year,
          business: `${business.toLocaleString(getLocale())} ${getVehicleDistanceUnit(config)}`,
          personal: `${personal.toLocaleString(getLocale())} ${getVehicleDistanceUnit(config)}`,
          share,
        }),
        { align: 'left', fontSize: 15 },
      ),
    ],
    { height: 70 },
  )
})

const tripRows = connect(({ state: { trips } }) => {
  const config = getConfig()
  return trips
    .slice(-40)
    .reverse()
    .map((trip) =>
      Div(
        [
          P(
            [
              new Date(trip.start).toLocaleDateString(getLocale(), { day: 'numeric', month: 'short' }),
              t(trip.category === 'business' ? 'mileage.business' : 'mileage.personal'),
              trip.end !== undefined
                ? `${Math.round(getTripDistance(trip))} ${getVehicleDistanceUnit(config)}`
                : t('mileage.inProgress'),
              trip.destination,
              trip.purpose,
            ]
              .filter(Boolean)
              .join(' · '),
            { align: 'left', fontSize: 14 },
          ),
        ],
        { height: 50, onTap: () => editTrip(trip) },
      ),
    )
})

async function editTrip(trip: MileageTrip) {
  const choice = await quickOptions(
    [
      {
        label: trip.category === 'business' ? t('mileage.markPersonal') : t('mileage.markBusiness'),
        value: 'category',
      },
      { label: t('mileage.editPurpose'), value: 'purpose' },
      { label: t('mileage.editDestination'), value: 'destination' },
    ],
    { title: t('mileage.editTitle') },
  )
  if (choice === 'category') {
    updateTrip(trip.start, { category: trip.category === 'business' ? 'personal' : 'business' })
  } else if (choice === 'purpose' || choice === 'destination') {
    const value = await textInput(choice === 'purpose' ? t('mileage.editPurpose') : t('mileage.editDestination'), {
      initValue: choice === 'purpose' ? trip.purpose : trip.destination,
    })
    if (value === null || value === undefined) return
    updateTrip(trip.start, { [choice]: value.trim() })
  } else {
    return
  }
  setState({ trips: readTrips() })
}

const exportRows = connect(() => {
  const year = new Date().getFullYear()
  const row = (label: string, forYear: number, businessOnly: boolean) =>
    Div([P(label, { color: statusColor('blue'), align: 'left', fontSize: 15 })], {
      onTap: async () => {
        await DocumentPicker.exportString(
          buildMileageCsv(getConfig(), forYear, businessOnly),
          `${t('mileage.fileName', { year: forYear })}.csv`,
        )
      },
    })
  return [
    row(t('mileage.exportBusiness', { year }), year, true),
    row(t('mileage.exportBusiness', { year: year - 1 }), year - 1, true),
    row(t('mileage.exportAll', { year }), year, false),
  ]
})

const settingsRow = connect(() =>
  Div([P(t('mileage.settings'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      let calendars: string[] = []
      try {
        calendars = (await Calendar.forEvents()).map((x) => x.title)
      } catch (_error) {
        calendars = []
      }
      await form<MileageConfig>({
        title: t('mileage.settings'),
        subtitle: t('mileage.settingsSubtitle'),
        onSubmit: (mileageConfig) => {
          const config = getConfig()
          config.mileageConfig = { ...getMileageConfig(config), ...mileageConfig }
          setConfig(config)
        },
        onStateChange: (state, _previousState): Partial<MileageConfig> => state,
        submitButtonText: t('common.save'),
        fields: {
          businessCalendars: {
            type: 'selectMulti',
            label: t('mileage.businessCalendars'),
            options: calendars,
            isRequired: false,
          },
        },
      })(getMileageConfig(getConfig()))
    },
  }),
)
